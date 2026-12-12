import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { geocodingService } from './geocodingService';

const fetchMock = vi.fn();

const jsonResponse = (body: unknown, ok = true, status = 200) =>
  ({
    ok,
    status,
    json: () => Promise.resolve(body),
  }) as Response;

describe('geocodingService', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('reverseGeocode', () => {
    it('returns a simplified address built from structured fields', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({
          display_name: '1036, Belgrano, Barrio La Cruz, Seccional 1°, Corrientes, Departamento Capital, Corrientes, 3400, Argentina',
          address: { house_number: '1036', road: 'Belgrano', suburb: 'Barrio La Cruz' },
        })
      );

      const result = await geocodingService.reverseGeocode(-27.4692, -58.8306);

      expect(result).toBe('Belgrano 1036');
      const url = fetchMock.mock.calls[0][0] as string;
      expect(url).toContain('nominatim.openstreetmap.org/reverse');
      expect(url).toContain('lat=-27.4692');
      expect(url).toContain('lon=-58.8306');
    });

    it('returns only the road when there is no house number', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({
          display_name: 'Moreno, Corrientes, Argentina',
          address: { road: 'Moreno' },
        })
      );
      await expect(geocodingService.reverseGeocode(-27.471, -58.831)).resolves.toBe('Moreno');
    });

    it('falls back to suburb/neighbourhood when there is no road', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({
          display_name: 'Barrio La Cruz, Corrientes, Argentina',
          address: { suburb: 'Barrio La Cruz' },
        })
      );
      await expect(geocodingService.reverseGeocode(-27.472, -58.832)).resolves.toBe('Barrio La Cruz');
    });

    it('returns null when the response has no usable address', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}));
      await expect(geocodingService.reverseGeocode(0, 0)).resolves.toBeNull();
    });

    it('throws on HTTP errors so callers can degrade gracefully', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse({}, false, 503));
      await expect(geocodingService.reverseGeocode(-27.4, -58.8)).rejects.toThrow();
    });
  });

  describe('searchAddress', () => {
    it('appends the Corrientes context and bounds the search geographically', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse([]));

      await geocodingService.searchAddress('Calle Falsa 123');

      const url = fetchMock.mock.calls[0][0] as string;
      expect(url).toContain('/search?');
      expect(url).toContain('countrycodes=ar');
      expect(url).toContain('bounded=1');
      expect(url).toContain('limit=1');
      const decoded = decodeURIComponent(url).replace(/\+/g, ' ');
      expect(decoded).toContain('q=Calle Falsa 123, Corrientes, Corrientes, Argentina');
      expect(url).toContain('viewbox=');
    });

    it('returns the first result with lat/lng and a simplified address', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse([
          {
            lat: '-27.4692',
            lon: '-58.8306',
            display_name: '1036, Belgrano, Corrientes, Argentina',
            address: { house_number: '1036', road: 'Belgrano' },
          },
        ])
      );

      const result = await geocodingService.searchAddress('Belgrano 1036');

      expect(result).toEqual({
        lat: -27.4692,
        lng: -58.8306,
        displayName: 'Belgrano 1036',
        hasHouseNumber: true,
        kind: 'address',
      });
    });

    it('classifies a street without house number as kind "street"', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse([
          {
            lat: '-27.4692',
            lon: '-58.8306',
            display_name: 'Moreno, Barrio Libertad, Corrientes, Argentina',
            category: 'highway',
            type: 'residential',
            name: 'Moreno',
            address: { road: 'Moreno' },
          },
        ])
      );

      const result = await geocodingService.searchAddress('Moreno');

      expect(result?.hasHouseNumber).toBe(false);
      expect(result?.kind).toBe('street');
      expect(result?.displayName).toBe('Moreno');
    });

    it('classifies a named place without number (park) as kind "place"', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse([
          {
            lat: '-27.4692',
            lon: '-58.8306',
            display_name: 'Plaza 25 de Mayo, Seccional 1°, Corrientes, Argentina',
            category: 'leisure',
            type: 'park',
            name: 'Plaza 25 de Mayo',
            address: { park: 'Plaza 25 de Mayo', suburb: 'Seccional 1°' },
          },
        ])
      );

      const result = await geocodingService.searchAddress('Plaza 25 de Mayo');

      expect(result?.kind).toBe('place');
      expect(result?.displayName).toBe('Plaza 25 de Mayo');
    });

    it('classifies ambiguous administrative matches as kind "other"', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse([
          {
            lat: '-27.4692',
            lon: '-58.8306',
            display_name: 'Seccional 1°, Corrientes, Argentina',
            category: 'boundary',
            type: 'administrative',
            name: 'Seccional 1°',
            address: { suburb: 'Seccional 1°' },
          },
        ])
      );

      const result = await geocodingService.searchAddress('Seccional 1');

      expect(result?.kind).toBe('other');
    });

    it('returns null when there are no results inside the area', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse([]));
      await expect(geocodingService.searchAddress('direccion inexistente xyz')).resolves.toBeNull();
    });

    it('returns null for empty or whitespace queries without calling fetch', async () => {
      await expect(geocodingService.searchAddress('   ')).resolves.toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns null when coordinates cannot be parsed', async () => {
      fetchMock.mockResolvedValueOnce(
        jsonResponse([{ lat: 'abc', lon: 'def', display_name: 'x' }])
      );
      await expect(geocodingService.searchAddress('algo')).resolves.toBeNull();
    });
  });
});
