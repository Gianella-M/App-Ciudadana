import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { catalogService } from '../services/catalogService';
import { geocodingService } from '../services/geocodingService';
import { FossilFormData, FossilTypeModel, MaterialTypeModel, PlaceTypeModel, BuildingRelationModel } from '../types';
import {
  validateCoordinates,
  validateFiles,
  MAX_FOSSIL_IMAGES,
  type FileValidationError,
} from '../utils/validation';
import { Check, Copy, Loader2, MapPin, Search } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { LocationMap } from '../components/LocationMap';

export const FossilForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<Partial<FossilFormData>>({
    title: '',
    description: '',
    latitude: -27.4692, // Corrientes default
    longitude: -58.8306,
    address: '',
    internetConsultation: false,
    comments: '',
    consent: false,
  });
  const [images, setImages] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<FileValidationError[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [geoNotice, setGeoNotice] = useState<{ type: 'info' | 'success' | 'error' | 'warning'; text: string } | null>(null);
  const [addressWarning, setAddressWarning] = useState(false);
  const [copiedCoord, setCopiedCoord] = useState<'lat' | 'lng' | null>(null);
  const [locationConfirmed, setLocationConfirmed] = useState(false);

  // Geocoding sync state: coords are the source of truth, address is derived.
  const reverseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geoSeqRef = useRef(0);
  const addressSeqRef = useRef(0);
  const addressWasSyncedRef = useRef(false);
  const lastSyncedAddressRef = useRef('');

  // Catalog data state
  const [fossilTypes, setFossilTypes] = useState<FossilTypeModel[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialTypeModel[]>([]);
  const [placeTypes, setPlaceTypes] = useState<PlaceTypeModel[]>([]);
  const [buildingRelations, setBuildingRelations] = useState<BuildingRelationModel[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);

  const scheduleReverseGeocode = useCallback((lat: number, lng: number) => {
    if (reverseTimerRef.current) {
      clearTimeout(reverseTimerRef.current);
    }
    const addressSnapshot = addressSeqRef.current;
    const seq = ++geoSeqRef.current;
    reverseTimerRef.current = setTimeout(async () => {
      setGeoNotice({ type: 'info', text: 'Buscando dirección para la ubicación...' });
      try {
        const displayName = await geocodingService.reverseGeocode(lat, lng);
        if (seq !== geoSeqRef.current) return;
        if (!displayName) {
          setGeoNotice({ type: 'info', text: 'No se encontró una dirección para este punto. Podés escribirla manualmente.' });
          return;
        }
        if (addressSeqRef.current !== addressSnapshot) {
          // El usuario escribió en el campo mientras se resolvía: conservar su texto.
          setGeoNotice({ type: 'info', text: `Dirección encontrada: ${displayName}` });
          return;
        }
        lastSyncedAddressRef.current = displayName;
        addressWasSyncedRef.current = true;
        setAddressWarning(false);
        setFormData((prev) => ({ ...prev, address: displayName }));
        setGeoNotice({ type: 'success', text: 'Dirección actualizada. Verificá que el marcador coincida con el lugar donde encontraste el fósil.' });
      } catch {
        if (seq !== geoSeqRef.current) return;
        setGeoNotice({
          type: 'error',
          text: 'No se pudo obtener la dirección automáticamente. Podés escribirla manualmente o ajustar el punto en el mapa.',
        });
      }
    }, 800);
  }, []);

  const handleGetLocation = () => {
    setGettingLocation(true);
    setGeoNotice(null);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setFormData((prev) => ({
            ...prev,
            latitude,
            longitude,
          }));
          setGettingLocation(false);
          setLocationConfirmed(true);
          setGeoNotice({
            type: 'info',
            text: 'Ubicación obtenida. Verificá que el marcador coincida con el lugar donde encontraste el fósil.',
          });
          scheduleReverseGeocode(latitude, longitude);
        },
        (err) => {
          let msg = 'No se pudo obtener la ubicación. Por favor, ingrésela manualmente.';
          if (err.code === 1) {
            msg = 'Permiso de ubicación denegado. Habilítalo en el icono 🔒 del navegador o ingresá las coordenadas manualmente.';
          } else if (err.code === 2) {
            msg = 'No se pudo determinar la ubicación (GPS/WiFi no disponible). Ingresá las coordenadas manualmente.';
          } else if (err.code === 3) {
            msg = 'La geolocalización tardó demasiado. Ingresá las coordenadas manualmente.';
          }
          setError(msg);
          setGettingLocation(false);
        }
      );
    } else {
      setError('Geolocalización no soportada por el navegador');
      setGettingLocation(false);
    }
  };

  const handleImagesChange = (files: File[]) => {
    setImages(files);
    // Re-validate to surface per-file errors after add/remove
    const { errors } = validateFiles(files);
    setFileErrors(errors);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (images.length === 0) {
      setError('Debe subir al menos una imagen del fósil');
      return;
    }

    // Validación final antes de submit (defensa en profundidad)
    const { valid, errors } = validateFiles(images);
    if (errors.length > 0 || valid.length === 0) {
      setFileErrors(errors);
      setError('Revisá las imágenes seleccionadas antes de enviar');
      return;
    }
    if (valid.length > MAX_FOSSIL_IMAGES) {
      setError(`Máximo ${MAX_FOSSIL_IMAGES} imágenes por fósil`);
      return;
    }

    if (!validateCoordinates(formData.latitude!, formData.longitude!)) {
      setError('Coordenadas inválidas');
      return;
    }

    if (!locationConfirmed) {
      setError('Seleccioná la ubicación: usá «Usar mi ubicación», hacé click en el mapa o buscá una dirección válida.');
      return;
    }

    if (!formData.consent) {
      setError('Debe aceptar el consentimiento para publicar');
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (key !== 'images' && value !== undefined) {
          formDataToSend.append(key, String(value));
        }
      });
      // Multi-image: append each file under the same field name `images`.
      valid.forEach((file) => formDataToSend.append('images', file));

      await fossilService.createFossil(formDataToSend);
      navigate('/my-fossils');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al registrar el fósil');
    } finally {
      setLoading(false);
    }
  };

  const submitDisabled = useMemo(
    () => loading || images.length === 0,
    [loading, images.length]
  );

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    addressSeqRef.current += 1;
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, address: value }));
    if (addressWasSyncedRef.current) {
      // Distinguir dirección editada a mano de una dirección geocodificada:
      // si difiere de la última sincronizada, las coordenadas pueden no corresponder.
      setAddressWarning(value.trim() !== lastSyncedAddressRef.current);
    }
  };

  const handleSearchAddress = async () => {
    const query = (formData.address || '').trim();
    if (!query) {
      setError('Escribí una dirección para buscar');
      return;
    }
    setError('');
    setSearchingAddress(true);
    setGeoNotice({ type: 'info', text: 'Buscando dirección...' });
    // Invalidar cualquier geocodificación inversa pendiente o en curso.
    geoSeqRef.current += 1;
    if (reverseTimerRef.current) {
      clearTimeout(reverseTimerRef.current);
      reverseTimerRef.current = null;
    }
    try {
      const result = await geocodingService.searchAddress(query);
      if (!result) {
        setLocationConfirmed(false);
        setGeoNotice({
          type: 'error',
          text: 'No encontramos esa dirección en Corrientes Capital. Verificá el nombre de la calle y la altura, o seleccioná la ubicación directamente en el mapa.',
        });
        return;
      }
      if (result.kind === 'address' || result.kind === 'place') {
        // Dirección completa o lugar identificable: candidato válido.
        lastSyncedAddressRef.current = result.displayName || query;
        addressWasSyncedRef.current = true;
        setAddressWarning(false);
        setLocationConfirmed(true);
        setFormData((prev) => ({
          ...prev,
          latitude: result.lat,
          longitude: result.lng,
          address: result.displayName || prev.address || '',
        }));
        setGeoNotice({
          type: 'success',
          text: result.kind === 'address'
            ? 'Dirección encontrada. Verificá que el marcador del mapa indique el lugar exacto donde encontraste el fósil; si es necesario, movelo manualmente.'
            : 'Lugar encontrado. Verificá que el marcador del mapa marque el punto exacto; si es necesario, ajustalo manualmente.',
        });
        return;
      }
      // Calle sin altura o coincidencia ambigua: no se mueve el marcador.
      setLocationConfirmed(false);
      setGeoNotice({
        type: 'warning',
        text: result.kind === 'street'
          ? `Encontramos "${result.displayName || query}", pero falta la altura. Agregá el número de calle o seleccioná el punto exacto en el mapa.`
          : `No pudimos identificar "${query}" con precisión dentro de Corrientes Capital. Seleccioná el punto exacto en el mapa.`,
      });
    } catch {
      setLocationConfirmed(false);
      setGeoNotice({
        type: 'error',
        text: 'No se pudo buscar la dirección (servicio no disponible). Podés marcar el punto en el mapa o reintentar más tarde.',
      });
    } finally {
      setSearchingAddress(false);
    }
  };

  const selectedLat = formData.latitude;
  const selectedLng = formData.longitude;

  const handleCopyCoord = async (kind: 'lat' | 'lng', value: number) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedCoord(kind);
      setTimeout(() => setCopiedCoord(null), 1500);
    } catch {
      // Portapapeles no disponible: el valor sigue visible para copiar manualmente.
    }
  };

  const handleLocationChange = useCallback((lat: number, lng: number) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
    // Click o arrastre del marcador = selección explícita del punto exacto.
    setLocationConfirmed(true);
    scheduleReverseGeocode(lat, lng);
  }, [scheduleReverseGeocode]);

  // Cancel pending debounced geocoding on unmount
  useEffect(() => {
    return () => {
      if (reverseTimerRef.current) {
        clearTimeout(reverseTimerRef.current);
      }
    };
  }, []);

  // Load catalog data on component mount
  useEffect(() => {
    const loadCatalogs = async () => {
      setLoadingCatalogs(true);
      try {
        const [fossilTypesData, materialTypesData, placeTypesData, buildingRelationsData] = await Promise.all([
          catalogService.getActiveFossilTypes(),
          catalogService.getActiveMaterialTypes(),
          catalogService.getActivePlaceTypes(),
          catalogService.getActiveBuildingRelations(),
        ]);
        setFossilTypes(fossilTypesData);
        setMaterialTypes(materialTypesData);
        setPlaceTypes(placeTypesData);
        setBuildingRelations(buildingRelationsData);

        // Set default values from first active options
        if (fossilTypesData.length > 0) {
          setFormData(prev => ({ ...prev, fossilTypeId: fossilTypesData[0].id }));
        }
        if (materialTypesData.length > 0) {
          setFormData(prev => ({ ...prev, materialTypeId: materialTypesData[0].id }));
        }
        if (placeTypesData.length > 0) {
          setFormData(prev => ({ ...prev, placeTypeId: placeTypesData[0].id }));
        }
        if (buildingRelationsData.length > 0) {
          setFormData(prev => ({ ...prev, buildingRelationId: buildingRelationsData[0].id }));
        }
      } catch (err) {
        console.error('Error loading catalog data:', err);
        setError('Error al cargar las opciones del formulario');
      } finally {
        setLoadingCatalogs(false);
      }
    };

    loadCatalogs();
  }, []);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card">
        <h1 className="text-2xl font-bold text-earth-600 mb-6">
          Registrar Nuevo Fósil
        </h1>
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Información del Hallazgo */}
          <section>
            <h2 className="text-lg font-semibold text-earth-500 mb-4">Información del Hallazgo</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Título del Hallazgo
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ej: Hallazgo en fachada de edificio"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Descripción (opcional)
                </label>
                <textarea
                  className="input-field"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
          </section>

          {/* Ubicación */}
          <section>
            <h2 className="text-lg font-semibold text-earth-500 mb-4">Ubicación</h2>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <button
                  type="button"
                  onClick={handleGetLocation}
                  className="btn-secondary flex items-center space-x-2"
                  disabled={gettingLocation}
                >
                  <MapPin className="w-4 h-4" />
                  <span>{gettingLocation ? 'Obteniendo...' : 'Usar mi ubicación'}</span>
                </button>
              </div>
              <LocationMap
                latitude={formData.latitude ?? -27.4692}
                longitude={formData.longitude ?? -58.8306}
                onLocationChange={handleLocationChange}
              />
              <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
                <p className="text-xs font-medium text-stone-500 mb-1">Ubicación seleccionada</p>
                {selectedLat == null || selectedLng == null ? (
                  <p className="text-sm text-stone-500">Seleccioná una ubicación en el mapa</p>
                ) : (
                  <div className="flex flex-wrap gap-x-6 gap-y-1">
                    {([
                      ['lat', 'Latitud', selectedLat],
                      ['lng', 'Longitud', selectedLng],
                    ] as const).map(([kind, label, value]) => (
                      <div key={kind} className="flex items-center space-x-1">
                        <span className="text-sm text-stone-600">{label}:</span>
                        <span className="text-sm font-mono text-stone-800">{value.toFixed(6)}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyCoord(kind, value)}
                          className="text-stone-400 hover:text-earth-600 transition-colors"
                          title={`Copiar ${label.toLowerCase()}`}
                          aria-label={`Copiar ${label.toLowerCase()}`}
                        >
                          {copiedCoord === kind ? (
                            <Check className="w-3.5 h-3.5 text-green-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {selectedLat != null && selectedLng != null && (
                  <div className="mt-2">
                    {locationConfirmed ? (
                      <span className="text-xs text-green-700 flex items-center space-x-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Ubicación seleccionada</span>
                      </span>
                    ) : (
                      <span className="text-xs text-amber-700">Sin ubicación seleccionada: usá «Usar mi ubicación», el mapa o una búsqueda válida</span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Dirección *
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    className="input-field flex-1"
                    value={formData.address}
                    onChange={handleAddressChange}
                    placeholder="Ingresá la calle y altura del lugar"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleSearchAddress}
                    disabled={searchingAddress || !(formData.address || '').trim()}
                    className="btn-secondary flex items-center space-x-1 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {searchingAddress ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    <span>Buscar</span>
                  </button>
                </div>
                <p className="mt-1 text-xs text-stone-400">
                  Si no tiene numeración, seleccioná el punto exacto en el mapa.
                </p>
                {addressWarning && (
                  <p className="mt-1 text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded">
                    Modificaste la dirección manualmente: las coordenadas pueden no corresponder.
                    Usá «Buscar» o ajustá el pin en el mapa para verificar la ubicación.
                  </p>
                )}
                {geoNotice && (
                  <p className={`mt-1 text-sm px-3 py-2 rounded border ${
                    geoNotice.type === 'error'
                      ? 'text-red-700 bg-red-50 border-red-200'
                      : geoNotice.type === 'warning'
                        ? 'text-amber-700 bg-amber-50 border-amber-200'
                        : geoNotice.type === 'success'
                          ? 'text-green-700 bg-green-50 border-green-200'
                          : 'text-blue-700 bg-blue-50 border-blue-200'
                  }`}>
                    {geoNotice.text}
                  </p>
                )}
                <p className="mt-1 text-xs text-stone-400">
                  Búsqueda de direcciones: © OpenStreetMap contributors
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Tipo de Lugar *
                </label>
                {loadingCatalogs ? (
                  <div className="input-field text-stone-500">Cargando opciones...</div>
                ) : (
                  <select
                    className="input-field"
                    value={formData.placeTypeId || ''}
                    onChange={(e) => setFormData({ ...formData, placeTypeId: e.target.value })}
                    required
                  >
                    {placeTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  ¿Del inmueble donde sacaste las fotos vos? (en caso de no ser propietario solicitamos la autorización a los propietarios) *
                </label>
                {loadingCatalogs ? (
                  <div className="input-field text-stone-500">Cargando opciones...</div>
                ) : (
                  <select
                    className="input-field"
                    value={formData.buildingRelationId || ''}
                    onChange={(e) => setFormData({ ...formData, buildingRelationId: e.target.value })}
                    required
                  >
                    {buildingRelations.map((relation) => (
                      <option key={relation.id} value={relation.id}>
                        {relation.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </section>

          {/* Información del Fósil */}
          <section>
            <h2 className="text-lg font-semibold text-earth-500 mb-4">Información del Fósil</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Tipo de Fósil *
                </label>
                {loadingCatalogs ? (
                  <div className="input-field text-stone-500">Cargando opciones...</div>
                ) : (
                  <select
                    className="input-field"
                    value={formData.fossilTypeId || ''}
                    onChange={(e) => setFormData({ ...formData, fossilTypeId: e.target.value })}
                    required
                  >
                    {fossilTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Tipo de Material *
                </label>
                {loadingCatalogs ? (
                  <div className="input-field text-stone-500">Cargando opciones...</div>
                ) : (
                  <select
                    className="input-field"
                    value={formData.materialTypeId || ''}
                    onChange={(e) => setFormData({ ...formData, materialTypeId: e.target.value })}
                    required
                  >
                    {materialTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="internetConsultation"
                  checked={formData.internetConsultation}
                  onChange={(e) => setFormData({ ...formData, internetConsultation: e.target.checked })}
                  className="w-4 h-4 text-earth-500"
                />
                <label htmlFor="internetConsultation" className="text-sm text-stone-700">
                  Consulté previamente en internet sobre este hallazgo
                </label>
              </div>
            </div>
          </section>

          {/* Imágenes */}
          <section>
            <h2 className="text-lg font-semibold text-earth-500 mb-4">
              Imágenes del Fósil <span className="text-sm font-normal text-stone-500">(hasta {MAX_FOSSIL_IMAGES})</span>
            </h2>
            <DropZone
              images={images}
              onChange={handleImagesChange}
              errors={fileErrors}
            />
          </section>

          {/* Comentarios */}
          <section>
            <h2 className="text-lg font-semibold text-earth-500 mb-4">Comentarios Adicionales</h2>
            <textarea
              className="input-field"
              rows={4}
              value={formData.comments || ''}
              onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
              placeholder="Cualquier información adicional que consideres relevante..."
            />
          </section>

          {/* Consentimiento */}
          <section>
            <div className="flex items-start space-x-2">
              <input
                type="checkbox"
                id="consent"
                checked={formData.consent}
                onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                className="w-4 h-4 text-earth-500 mt-1"
                required
              />
              <label htmlFor="consent" className="text-sm text-stone-700">
                Consiento que la información y la imagen proporcionada sean utilizadas para fines
                científicos y educativos dentro del proyecto Fósiles Urbanos Corrientes.
              </label>
            </div>
          </section>

          <button
            type="submit"
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={submitDisabled}
          >
            {loading ? 'Registrando...' : 'Registrar Fósil'}
          </button>
        </form>
      </div>
    </div>
  );
};
