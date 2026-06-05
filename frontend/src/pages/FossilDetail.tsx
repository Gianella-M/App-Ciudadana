import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { FossilRecord } from '../types';
import { MapPin, Calendar, User, FileText, CheckCircle, XCircle, Clock, ArrowLeft, Map as MapIcon, ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { getImageUrl } from '../utils/imageUtils';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { DivIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

const createCustomIcon = (color: string) => {
  return new DivIcon({
    className: 'custom-marker',
    html: `<div style="
      background-color: ${color};
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
};

const approvedIcon = createCustomIcon('#22c55e');
const pendingIcon = createCustomIcon('#f59e0b');
const rejectedIcon = createCustomIcon('#ef4444');

function MapViewComponent({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

export const FossilDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [fossil, setFossil] = useState<FossilRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadFossil();
  }, [id]);

  const loadFossil = async () => {
    if (!id) return;
    try {
      const data = await fossilService.getFossilById(id);
      setFossil(data);
    } catch (err: any) {
      setError('Error al cargar el fósil');
    } finally {
      setLoading(false);
    }
  };

  const getMarkerIcon = (status: string) => {
    switch (status) {
      case 'APROBADO':
        return approvedIcon;
      case 'RECHAZADO':
        return rejectedIcon;
      case 'PENDIENTE':
      default:
        return pendingIcon;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APROBADO':
        return 'bg-nature-100 text-nature-800 border-nature-300';
      case 'RECHAZADO':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'PENDIENTE':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APROBADO':
        return <CheckCircle className="w-5 h-5" />;
      case 'RECHAZADO':
        return <XCircle className="w-5 h-5" />;
      case 'PENDIENTE':
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-earth-500"></div>
      </div>
    );
  }

  if (error || !fossil) {
    return (
      <div className="card text-center py-12">
        <p className="text-red-600">{error || 'Fósil no encontrado'}</p>
        <Link to="/fossils" className="btn-primary mt-4 inline-block">
          Volver a Hallazgos
        </Link>
      </div>
    );
  }

  const hasImages = fossil.images && fossil.images.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-stone-600 hover:text-earth-600 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Volver</span>
        </button>
        <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg border ${getStatusColor(fossil.status)}`}>
          {getStatusIcon(fossil.status)}
          <span className="font-medium">{fossil.status}</span>
        </div>
      </div>

      <div className="card">
        <h1 className="section-title mb-2">{fossil.title}</h1>
        {fossil.comments && <p className="text-stone-600">{fossil.comments}</p>}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center space-x-2">
            <FileText className="w-5 h-5" />
            <span>Información del Hallazgo</span>
          </h2>
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <MapPin className="w-5 h-5 text-earth-600 mt-0.5" />
              <div>
                <p className="font-medium text-stone-800">Ubicación</p>
                <p className="text-stone-600">{fossil.address}</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Calendar className="w-5 h-5 text-earth-600 mt-0.5" />
              <div>
                <p className="font-medium text-stone-800">Fecha de Registro</p>
                <p className="text-stone-600">
                  {new Date(fossil.createdAt).toLocaleDateString('es-AR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <User className="w-5 h-5 text-earth-600 mt-0.5" />
              <div>
                <p className="font-medium text-stone-800">Registrado por</p>
                <p className="text-stone-600">{fossil.user?.name || 'Anónimo'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center space-x-2">
            <MapIcon className="w-5 h-5" />
            <span>Ubicación en el Mapa</span>
          </h2>
          <div className="h-64 rounded-lg overflow-hidden">
            <MapContainer
              center={[fossil.latitude, fossil.longitude]}
              zoom={15}
              style={{ height: '100%', width: '100%' }}
              className="z-0"
            >
              <TileLayer
                url={import.meta.env.VITE_MAP_TILE_LAYER || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <MapViewComponent center={[fossil.latitude, fossil.longitude]} />
              <Marker
                position={[fossil.latitude, fossil.longitude]}
                icon={getMarkerIcon(fossil.status)}
              >
                <Popup>{fossil.title}</Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-bold text-earth-700 mb-4">Detalles Técnicos</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-stone-500">Tipo de Fósil</p>
            <p className="font-medium text-stone-800">{fossil.fossilType}</p>
          </div>
          <div>
            <p className="text-sm text-stone-500">Material</p>
            <p className="font-medium text-stone-800">{fossil.materialType}</p>
          </div>
          <div>
            <p className="text-sm text-stone-500">Tipo de Lugar</p>
            <p className="font-medium text-stone-800">{fossil.placeType}</p>
          </div>
          <div>
            <p className="text-sm text-stone-500">Relación con el Edificio</p>
            <p className="font-medium text-stone-800">
              {{
                PROPIETARIO: 'Propietario',
                INQUILINO: 'Inquilino',
                VECINO: 'Vecino',
                TRANSEUNTE: 'Transeúnte',
                OTRO: 'Otro',
              }[fossil.buildingRelation]}
            </p>
          </div>
          <div>
            <p className="text-sm text-stone-500">Rango de Edad</p>
            <p className="font-medium text-stone-800">
              {{
                UNDER_18: 'Menos de 18 años',
                AGE_18_30: '18 - 30 años',
                AGE_31_50: '31 - 50 años',
                AGE_51_PLUS: 'Más de 50 años',
              }[fossil.ageRange]}
            </p>
          </div>
          <div>
            <p className="text-sm text-stone-500">Consulta en Internet</p>
            <p className="font-medium text-stone-800">{fossil.internetConsultation ? 'Sí' : 'No'}</p>
          </div>
        </div>
      </div>

      {hasImages && <ImageCarousel images={fossil.images} title={fossil.title} />}
    </div>
  );
};

interface ImageCarouselProps {
  images: NonNullable<FossilRecord['images']>;
  title: string;
}

/**
 * Carrusel de imágenes con navegación prev/next y soporte de teclado.
 * - Wrap-around: en la última imagen, "next" va a la primera.
 * - Si hay una sola imagen, oculta los controles.
 * - Si hay 0 imágenes, no se renderiza (responsabilidad del padre).
 */
const ImageCarousel: React.FC<ImageCarouselProps> = ({ images, title }) => {
  const total = images.length;
  const [index, setIndex] = useState(0);

  // Clamp defensivo: si la longitud cambia, no permitir índices fuera de rango.
  useEffect(() => {
    setIndex((i) => Math.max(0, Math.min(i, total - 1)));
  }, [total]);

  if (total === 0) return null;

  const goPrev = () => setIndex((i) => (i - 1 + total) % total);
  const goNext = () => setIndex((i) => (i + 1) % total);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const current = images[index];
  const showControls = total > 1;

  return (
    <div className="card">
      <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center justify-between">
        <span className="flex items-center space-x-2">
          <ImageIcon className="w-5 h-5" />
          <span>Imágenes</span>
        </span>
        {showControls && (
          <span className="text-sm font-normal text-stone-500" aria-live="polite">
            {index + 1} / {total}
          </span>
        )}
      </h2>
      <div
        className="relative focus:outline-none focus:ring-2 focus:ring-amber-500 rounded-lg"
        tabIndex={0}
        role="region"
        aria-label="Carrusel de imágenes del fósil"
        onKeyDown={onKeyDown}
      >
        <img
          src={getImageUrl(current.imagePath)}
          alt={`${title} - imagen ${index + 1}`}
          className="rounded-lg w-full max-h-96 object-cover"
        />
        {showControls && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Imagen anterior"
              className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/90 hover:bg-white text-stone-800 rounded-full p-2 shadow-md transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Imagen siguiente"
              className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/90 hover:bg-white text-stone-800 rounded-full p-2 shadow-md transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
