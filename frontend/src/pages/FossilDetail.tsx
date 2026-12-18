import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fossilService } from '../services/fossilService';
import { FossilRecord, Era, Validation } from '../types';
import { MapPin, Calendar, User, FileText, CheckCircle, XCircle, Clock, ArrowLeft, Map as MapIcon, Globe, ShieldCheck } from 'lucide-react';
import { ImageCarousel } from '../components/ImageCarousel';
import { ExpertObservations } from '../components/ExpertObservations';
import { Tooltip } from '../components/ui/Tooltip';
import { useAuth } from '../hooks/useAuth';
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

const ERA_LABELS: Record<Era, string> = {
  PRECAMBRICO: 'Precámbrico',
  PALEOZOICO: 'Paleozoico',
  MESOZOICO: 'Mesozoico',
  CENOZOICO: 'Cenozoico',
};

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
  const { isExpert } = useAuth();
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

  const getStatusTooltip = (status: string) => {
    switch (status) {
      case 'APROBADO':
        return 'Este hallazgo fue revisado y aprobado por un experto del proyecto. La información fue validada y forma parte del catálogo público.';
      case 'RECHAZADO':
        return 'Este hallazgo fue revisado por un experto y no cumplió los criterios necesarios para su validación.';
      case 'PENDIENTE':
      default:
        return 'Este hallazgo aún se encuentra en proceso de revisión por parte de un experto.';
    }
  };

  const formatDate = (value?: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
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

  // EXPERTO/SUPER_ADMIN ven los datos técnicos completos. CIUDADANO,
  // OPERADOR y visitantes anónimos ven la vista simplificada.
  const canSeeTechnicalDetails = isExpert();

  // Latest validation (validations arrive ordered by validatedAt desc).
  const latestValidation: Validation | undefined = fossil.validations?.[0];

  return (
    <div className="space-y-6">
      {/* 1. Encabezado */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary inline-flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>
        <Tooltip content={getStatusTooltip(fossil.status)} position="bottom">
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg border ${getStatusColor(fossil.status)}`}>
            {getStatusIcon(fossil.status)}
            <span className="font-medium">{fossil.status}</span>
          </div>
        </Tooltip>
      </div>

      {/* 2. Título */}
      <div className="card">
        <h1 className="section-title mb-2">{fossil.title}</h1>
        {fossil.comments && <p className="text-stone-600">{fossil.comments}</p>}
      </div>

      {/* 3. Galería de fotografías — inmediatamente después del título.
          ImageCarousel maneja 0/1/N imágenes (placeholder, controles,
          lightbox) y las recibe ordenadas por FossilImage.order. */}
      <ImageCarousel images={fossil.images || []} title={fossil.title} />

      {/* 4 + 5. Información general y ubicación/mapa */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center space-x-2">
            <FileText className="w-5 h-5" />
            <span>Información del Hallazgo</span>
          </h2>
          <div className="space-y-4">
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
                <p className="text-stone-600">
                  {fossil.user ? `${fossil.user.firstName} ${fossil.user.lastName}` : 'Anónimo'}
                </p>
              </div>
            </div>
            {fossil.description && (
              <div>
                <p className="font-medium text-stone-800">Descripción</p>
                <p className="text-stone-600 whitespace-pre-wrap">{fossil.description}</p>
              </div>
            )}

            {/* Datos técnicos del hallazgo */}
            <div className="border-t border-stone-200 pt-4 space-y-3">
              <div>
                <p className="text-sm text-stone-500">Tipo de Fósil</p>
                <p className="font-medium text-stone-800">{fossil.fossilTypeModel?.name || fossil.fossilType}</p>
              </div>
              <div>
                <p className="text-sm text-stone-500">Material</p>
                <p className="font-medium text-stone-800">{fossil.materialTypeModel?.name || fossil.materialType}</p>
              </div>
              <div>
                <p className="text-sm text-stone-500">Tipo de Lugar</p>
                <p className="font-medium text-stone-800">{fossil.placeTypeModel?.name || fossil.placeType}</p>
              </div>
              {fossil.era && (
                <div>
                  <p className="text-sm text-stone-500">Época / Antigüedad</p>
                  <p className="font-medium text-stone-800">{ERA_LABELS[fossil.era] ?? fossil.era}</p>
                </div>
              )}

              {/* Campos técnicos solo para EXPERTO/SUPER_ADMIN */}
              {canSeeTechnicalDetails && (
                <>
                  <div>
                    <p className="text-sm text-stone-500">Relación con el Edificio</p>
                    <p className="font-medium text-stone-800">
                      {fossil.buildingRelationModel?.name || fossil.buildingRelation}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-stone-500">Consulta en Internet</p>
                    <p className="font-medium text-stone-800 flex items-center space-x-1">
                      <Globe className="w-4 h-4 text-stone-400" />
                      <span>{fossil.internetConsultation ? 'Sí' : 'No'}</span>
                    </p>
                    {fossil.consultedSite && (
                      <p className="text-xs text-stone-500 mt-1">{fossil.consultedSite}</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center space-x-2">
            <MapIcon className="w-5 h-5" />
            <span>Ubicación en el Mapa</span>
          </h2>
          <div className="space-y-3 mb-4">
            <div className="flex items-start space-x-3">
              <MapPin className="w-5 h-5 text-earth-600 mt-0.5" />
              <div>
                <p className="font-medium text-stone-800">Dirección</p>
                <p className="text-stone-600">
                  {fossil.address}
                  {fossil.city ? `, ${fossil.city}` : ''}
                  {fossil.province ? `, ${fossil.province}` : ''}
                </p>
              </div>
            </div>
            <div>
              <p className="text-sm text-stone-500">Coordenadas</p>
              <p className="font-medium text-stone-800">
                {fossil.latitude.toFixed(5)}, {fossil.longitude.toFixed(5)}
              </p>
            </div>
          </div>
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

      {/* 6. Información de validación — solo si existe un registro.
          El motivo de rechazo (Validation.comment en status RECHAZADO)
          se muestra aquí, separado de las observaciones científicas. */}
      {latestValidation && (
        <div
          className={`card border-l-4 ${
            latestValidation.status === 'RECHAZADO'
              ? 'border-l-red-500'
              : latestValidation.status === 'APROBADO'
                ? 'border-l-nature-500'
                : 'border-l-amber-500'
          }`}
          data-testid="validation-section"
        >
          <h2 className="text-lg font-bold text-earth-700 mb-4 flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5" />
            <span>Información de validación</span>
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <p>
                <span className="font-medium text-stone-500">Estado: </span>
                <span className="text-stone-800">{latestValidation.status}</span>
              </p>
              <p>
                <span className="font-medium text-stone-500">Experto: </span>
                <span className="text-stone-800">
                  {latestValidation.expert
                    ? `${latestValidation.expert.firstName} ${latestValidation.expert.lastName}`
                    : 'No registrado'}
                </span>
              </p>
              <p>
                <span className="font-medium text-stone-500">Fecha: </span>
                <span className="text-stone-800">{formatDate(latestValidation.validatedAt)}</span>
              </p>
            </div>
            {latestValidation.comment && (
              <div
                className={`rounded-lg p-3 mt-2 ${
                  latestValidation.status === 'RECHAZADO'
                    ? 'bg-red-50 border border-red-200'
                    : 'bg-stone-50 border border-stone-200'
                }`}
              >
                <p className="font-medium text-stone-700 mb-1">
                  {latestValidation.status === 'RECHAZADO' ? 'Motivo del rechazo:' : 'Comentario:'}
                </p>
                <p className="text-stone-700 whitespace-pre-wrap">{latestValidation.comment}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Observaciones del experto — sección diferenciada,
          independiente del estado de validación. */}
      <ExpertObservations fossilId={fossil.id} />
    </div>
  );
};
