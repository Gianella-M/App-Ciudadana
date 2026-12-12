const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
// Nominatim usage policy: maximum 1 request per second. Requests are
// serialized through a queue that enforces this interval. NOTE: this only
// limits requests per browser tab; it cannot guarantee a global limit across
// all users (see report / backend proxy recommendation).
const MIN_REQUEST_INTERVAL_MS = 1100;

// Geographic scope: Corrientes Capital (urban area), Argentina.
// Viewbox verified against Nominatim reverse lookups on 2026-12-11:
//   - North/West bounded by the Paraná river (~-27.44 / ~-58.88)
//   - East bounded before Santa Ana / Laguna Brava fringe (~-58.68)
//   - South bounded before the Riachuelo municipality (~-27.56)
// Format required by Nominatim: left,top,right,bottom (minLon,maxLat,maxLon,minLat)
const CORRIENTES_VIEWBOX = '-58.88,-27.44,-58.68,-27.56';
const SEARCH_CONTEXT = 'Corrientes, Corrientes, Argentina';

// Short-lived in-memory cache to avoid duplicate requests (repeat searches,
// marker adjustments near the same point). Per-tab only.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const responseCache = new Map<string, { value: unknown; expiresAt: number }>();

function cacheGet<T>(key: string): T | undefined {
  const entry = responseCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt < Date.now()) {
    responseCache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

function cacheSet(key: string, value: unknown): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest !== undefined) responseCache.delete(oldest);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export type GeocodeKind = 'address' | 'place' | 'street' | 'other';

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  /** True when Nominatim matched a specific address with a street number. */
  hasHouseNumber: boolean;
  /**
   * - 'address': calle + altura verificable.
   * - 'place': lugar identificable sin numeración (plaza, parque, edificio con nombre, etc.).
   * - 'street': solo una calle, sin altura.
   * - 'other': coincidencia ambigua o no verificable.
   */
  kind: GeocodeKind;
}

interface NominatimFeature {
  name?: string;
  category?: string;
  class?: string;
  type?: string;
  addresstype?: string;
}

interface NominatimAddress {
  road?: string;
  house_number?: string;
  suburb?: string;
  neighbourhood?: string;
  [key: string]: unknown;
}

interface NominatimSearchItem extends NominatimFeature {
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddress;
}

interface NominatimReverseResult extends NominatimFeature {
  display_name?: string;
  address?: NominatimAddress;
}

let lastRequestAt = 0;
let requestQueue: Promise<unknown> = Promise.resolve();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = requestQueue.then(async () => {
    const wait = MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt);
    if (wait > 0) {
      await sleep(wait);
    }
    lastRequestAt = Date.now();
    return task();
  });
  requestQueue = run.catch(() => undefined);
  return run;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Geocoding service error: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

// Categorías de Nominatim (jsonv2 usa `category`; `class` es el nombre en la
// API XML/JSON antigua) que corresponden a lugares identificables: plazas,
// parques, edificios, monumentos, etc. Se excluyen 'boundary', 'place'
// (salvo place=square), 'highway', etc., que producen coincidencias ambiguas.
const PLACE_CATEGORIES = new Set(['leisure', 'amenity', 'tourism', 'historic', 'building', 'man_made']);

function featureCategory(feature: NominatimFeature): string {
  return feature.category ?? feature.class ?? '';
}

function hasStreetNumber(address: NominatimAddress | undefined): boolean {
  return Boolean(address?.house_number?.trim());
}

function classifySearchResult(item: NominatimSearchItem): GeocodeKind {
  if (hasStreetNumber(item.address)) {
    return 'address';
  }
  const category = featureCategory(item);
  if (category === 'highway') {
    return 'street';
  }
  const isNamedSquare = category === 'place' && item.type === 'square';
  if (item.name?.trim() && (PLACE_CATEGORIES.has(category) || isNamedSquare)) {
    return 'place';
  }
  return 'other';
}

/**
 * Builds a short descriptive address from Nominatim structured fields.
 * Examples: "Belgrano 1036", "Moreno", "Plaza 25 de Mayo".
 * Falls back to the full display_name only when no structured fields exist,
 * so callers always receive a usable address.
 */
function buildShortAddress(
  address: NominatimAddress | undefined,
  displayName: string | undefined,
  feature?: NominatimFeature
): string | null {
  const road = address?.road?.trim();
  const houseNumber = address?.house_number?.trim();
  if (road && houseNumber) {
    return `${road} ${houseNumber}`;
  }
  if (road) {
    return road;
  }
  // Lugar identificable sin numeración: priorizar el nombre del lugar
  // (feature.name o la clave type/class dentro de address) sobre el suburb.
  const categoryKey = feature?.class ?? feature?.category;
  const placeFromAddress =
    (feature?.type && typeof address?.[feature.type] === 'string' ? (address[feature.type] as string).trim() : '') ||
    (categoryKey && typeof address?.[categoryKey] === 'string' ? (address[categoryKey] as string).trim() : '');
  const placeName = feature?.name?.trim() || placeFromAddress;
  if (placeName) {
    return placeName;
  }
  const area = address?.suburb?.trim() || address?.neighbourhood?.trim();
  if (area) {
    return area;
  }
  const fallback = displayName?.trim();
  return fallback || null;
}

export const geocodingService = {
  /**
   * Reverse geocoding: coordinates -> short descriptive address.
   * Returns the simplified address, or null if Nominatim has no data.
   * Throws on network/HTTP errors so callers can degrade gracefully.
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
    const cacheKey = `reverse:${latitude.toFixed(5)},${longitude.toFixed(5)}`;
    const cached = cacheGet<string | null>(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: String(latitude),
      lon: String(longitude),
      zoom: '18',
      addressdetails: '1',
      'accept-language': 'es',
    });
    const data = await enqueue(() =>
      fetchJson<NominatimReverseResult>(`${NOMINATIM_BASE_URL}/reverse?${params}`)
    );
    const address = buildShortAddress(data.address, data.display_name, data);
    cacheSet(cacheKey, address);
    return address;
  },

  /**
   * Direct geocoding restricted to Corrientes Capital.
   * The user's query is expanded with the geographic context and bounded
   * by a viewbox, so results outside the urban area are never returned.
   * Returns the best match with a simplified address, or null if nothing
   * was found inside the area. Throws on network/HTTP errors.
   */
  async searchAddress(query: string): Promise<GeocodeResult | null> {
    const trimmed = query.trim();
    if (!trimmed) {
      return null;
    }
    const cacheKey = `search:${trimmed.toLowerCase()}`;
    const cached = cacheGet<GeocodeResult | null>(cacheKey);
    if (cached !== undefined) {
      return cached;
    }

    const params = new URLSearchParams({
      format: 'jsonv2',
      q: `${trimmed}, ${SEARCH_CONTEXT}`,
      limit: '1',
      addressdetails: '1',
      'accept-language': 'es',
      countrycodes: 'ar',
      viewbox: CORRIENTES_VIEWBOX,
      bounded: '1',
      dedupe: '1',
    });
    const results = await enqueue(() =>
      fetchJson<NominatimSearchItem[]>(`${NOMINATIM_BASE_URL}/search?${params}`)
    );
    const first = results[0];
    if (!first) {
      cacheSet(cacheKey, null);
      return null;
    }
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      cacheSet(cacheKey, null);
      return null;
    }
    const result: GeocodeResult = {
      lat,
      lng,
      displayName: buildShortAddress(first.address, first.display_name, first) ?? '',
      hasHouseNumber: hasStreetNumber(first.address),
      kind: classifySearchResult(first),
    };
    cacheSet(cacheKey, result);
    return result;
  },
};
