import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { catalogService } from '../services/catalogService';
import { FossilFormData, FossilTypeModel, MaterialTypeModel, PlaceTypeModel, BuildingRelationModel } from '../types';
import {
  validateCoordinates,
  validateFiles,
  MAX_FOSSIL_IMAGES,
  type FileValidationError,
} from '../utils/validation';
import { MapPin } from 'lucide-react';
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

  // Catalog data state
  const [fossilTypes, setFossilTypes] = useState<FossilTypeModel[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialTypeModel[]>([]);
  const [placeTypes, setPlaceTypes] = useState<PlaceTypeModel[]>([]);
  const [buildingRelations, setBuildingRelations] = useState<BuildingRelationModel[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);

  const handleGetLocation = () => {
    setGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData({
            ...formData,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setGettingLocation(false);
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

  const handleLocationChange = useCallback((lat: number, lng: number) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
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
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Dirección *
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                />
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
