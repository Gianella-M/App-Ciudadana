import React, { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { FossilFormData, FossilType, MaterialType, PlaceType, AgeRange } from '../types';
import {
  validateCoordinates,
  validateFiles,
  MAX_FOSSIL_IMAGES,
  type FileValidationError,
} from '../utils/validation';
import { MapPin } from 'lucide-react';
import { DropZone } from '../components/DropZone';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { DivIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

export const FossilForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<Partial<FossilFormData>>({
    title: '',
    description: '',
    ageRange: 'AGE_26_35',
    placeType: 'EDIFICIO',
    latitude: -27.4692, // Corrientes default
    longitude: -58.8306,
    address: '',
    buildingRelation: 'PROPIETARIO',
    fossilType: 'DESCONOCIDO',
    internetConsultation: false,
    materialType: 'OTRO',
    comments: '',
    consent: false,
  });
  const [images, setImages] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<FileValidationError[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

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
      navigate('/fossils/my');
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

  // Componente interno: mapa interactivo con pin arrastrable
  const LocationMap: React.FC = () => {
    const position: [number, number] = [formData.latitude ?? -27.4692, formData.longitude ?? -58.8306];

    const handleMapClick = useCallback((e: { latlng: { lat: number; lng: number } }) => {
      setFormData((prev) => ({
        ...prev,
        latitude: e.latlng.lat,
        longitude: e.latlng.lng,
      }));
    }, []);

    const MapClickHandler = () => {
      useMapEvents({ click: handleMapClick });
      return null;
    };

    return (
      <div className="rounded-lg overflow-hidden border border-stone-300 shadow-sm">
        <MapContainer
          center={position}
          zoom={15}
          style={{ height: '280px', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            url={import.meta.env.VITE_MAP_TILE_LAYER || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapClickHandler />
          <Marker
            position={position}
            draggable={true}
            eventHandlers={{
              dragend: (e) => {
                const marker = e.target;
                const latLng = marker.getLatLng();
                setFormData((prev) => ({
                  ...prev,
                  latitude: latLng.lat,
                  longitude: latLng.lng,
                }));
              },
            }}
            icon={new DivIcon({
              className: 'custom-marker',
              html: `<div style="
                background-color: #d97706;
                width: 24px;
                height: 24px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
              "></div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12],
            })}
          />
        </MapContainer>
        <p className="text-xs text-stone-500 bg-stone-50 px-3 py-2">
          Arrastrá el pin naranja o hacé click en el mapa para ajustar la ubicación exacta.
        </p>
      </div>
    );
  };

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
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Rango Etario *
                </label>
                <select
                  id="ageRange"
                  name="ageRange"
                  value={formData.ageRange}
                  onChange={(e) => setFormData({ ...formData, ageRange: e.target.value as AgeRange })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                >
                  <option value="">Seleccionar rango de edad</option>
                  <option value="AGE_18_25">18-25</option>
                  <option value="AGE_26_35">26-35</option>
                  <option value="AGE_36_45">36-45</option>
                  <option value="AGE_46_55">46-55</option>
                  <option value="AGE_56_65">56-65</option>
                  <option value="AGE_65_PLUS">65+</option>
                </select>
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
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">
                    Latitud *
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="input-field"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">
                    Longitud *
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="input-field"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <LocationMap />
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
                <select
                  className="input-field"
                  value={formData.placeType}
                  onChange={(e) => setFormData({ ...formData, placeType: e.target.value as PlaceType })}
                  required
                >
                  <option value="EDIFICIO">Edificio</option>
                  <option value="PARQUE">Parque</option>
                  <option value="CALLE">Calle</option>
                  <option value="PLAZA">Plaza</option>
                  <option value="CONSTRUCCION">Construcción</option>
                  <option value="OTRO">Otro</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  ¿Del inmueble donde sacaste las fotos vos? (en caso de no ser propietario solicitamos la autorización a los propietarios) *
                </label>
                <select
                  className="input-field"
                  value={formData.buildingRelation}
                  onChange={(e) => setFormData({ ...formData, buildingRelation: e.target.value as any })}
                  required
                >
                  <option value="PROPIETARIO">Propietario</option>
                  <option value="INQUILINO">Inquilino</option>
                  <option value="VECINO">Vecino</option>
                  <option value="TRANSEUNTE">Transeúnte</option>
                  <option value="OTRO">Otro</option>
                </select>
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
                <select
                  className="input-field"
                  value={formData.fossilType}
                  onChange={(e) => setFormData({ ...formData, fossilType: e.target.value as FossilType })}
                  required
                >
                  <option value="MOLUSCO">Molusco</option>
                  <option value="VEGETAL">Vegetal</option>
                  <option value="VERTEBRADO">Vertebrado</option>
                  <option value="INVERTEBRADO">Invertebrado</option>
                  <option value="OTRO">Otro</option>
                  <option value="DESCONOCIDO">Desconocido</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Tipo de Material *
                </label>
                <select
                  className="input-field"
                  value={formData.materialType}
                  onChange={(e) => setFormData({ ...formData, materialType: e.target.value as MaterialType })}
                  required
                >
                  <option value="CALIZA">Caliza</option>
                  <option value="ARCILLA">Arcilla</option>
                  <option value="SILICE">Sílice</option>
                  <option value="HUESO">Hueso</option>
                  <option value="MADERA">Madera</option>
                  <option value="OTRO">Otro</option>
                </select>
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
