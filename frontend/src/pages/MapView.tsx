import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { DivIcon } from 'leaflet';
import { fossilService } from '../services/fossilService';
import { FossilRecord, ApprovalStatus } from '../types';
import { useAuth } from '../hooks/useAuth';
import { Eye, MapPin, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { getImageUrl, getPlaceholderImageUrl } from '../utils/imageUtils';

// Custom marker icons based on status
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
    map.setView(center, 13);
  }, [center, map]);
  return null;
}

export const MapView: React.FC = () => {
  const { isExpert, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
  });

  useEffect(() => {
    loadFossils();
  }, []);

  const loadFossils = async () => {
    try {
      const canViewAll = isExpert() || isSuperAdmin();
      if (canViewAll) {
        const response = await fossilService.getFossils(1, 100);
        const fossils = response.data || [];
        setFossils(fossils);
        setStats({
          total: fossils.length,
          approved: fossils.filter((f: FossilRecord) => f.status === 'APROBADO').length,
          pending: fossils.filter((f: FossilRecord) => f.status === 'PENDIENTE').length,
          rejected: fossils.filter((f: FossilRecord) => f.status === 'RECHAZADO').length,
        });
      } else {
        const response = await fossilService.getApprovedFossils();
        const fossils = Array.isArray(response) ? response : (response as any).data || [];
        setFossils(fossils);
        setStats({
          total: fossils.length,
          approved: fossils.length,
          pending: 0,
          rejected: 0,
        });
      }
    } catch (err: any) {
      setError('Error al cargar los fósiles');
      setFossils([]);
    } finally {
      setLoading(false);
    }
  };

  const getMarkerIcon = (status: ApprovalStatus) => {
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

  const canViewAllStatuses = isExpert() || isSuperAdmin();
  
  const filteredFossils = statusFilter.length === 0 
    ? fossils 
    : fossils.filter(f => statusFilter.includes(f.status as ApprovalStatus));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-earth-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="section-title mb-2">Mapa de Fósiles</h1>
          <p className="text-stone-600">
            Explora los fósiles {canViewAllStatuses ? 'registrados' : 'aprobados'} en el mapa interactivo
          </p>
        </div>
        {canViewAllStatuses && (
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-4 py-2 bg-white rounded-xl shadow-sm hover:shadow-md transition-all"
            >
              <Filter className="w-4 h-4 text-earth-600" />
              <span className="text-sm font-medium text-stone-700">Filtros</span>
            </button>
            <div className="flex items-center space-x-4 bg-white rounded-xl p-4 shadow-sm">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded-full bg-nature-500"></div>
                <span className="text-sm text-stone-600">Aprobado ({stats.approved})</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded-full bg-amber-500"></div>
                <span className="text-sm text-stone-600">Pendiente ({stats.pending})</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded-full bg-red-500"></div>
                <span className="text-sm text-stone-600">Rechazado ({stats.rejected})</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {!canViewAllStatuses && (
        <div className="card-plain">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded-full bg-nature-500"></div>
              <span className="text-sm text-stone-600">Aprobados ({stats.approved})</span>
            </div>
          </div>
        </div>
      )}

      {canViewAllStatuses && showFilters && (
        <div className="card-plain">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-stone-700">Filtrar por estado:</span>
            <button
              onClick={() => {
                if (statusFilter.includes('APROBADO' as ApprovalStatus)) {
                  setStatusFilter(statusFilter.filter(s => s !== 'APROBADO'));
                } else {
                  setStatusFilter([...statusFilter, 'APROBADO' as ApprovalStatus]);
                }
              }}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                statusFilter.includes('APROBADO' as ApprovalStatus)
                  ? 'bg-nature-600 text-white shadow-md'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              Aprobados
            </button>
            <button
              onClick={() => {
                if (statusFilter.includes('PENDIENTE' as ApprovalStatus)) {
                  setStatusFilter(statusFilter.filter(s => s !== 'PENDIENTE'));
                } else {
                  setStatusFilter([...statusFilter, 'PENDIENTE' as ApprovalStatus]);
                }
              }}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                statusFilter.includes('PENDIENTE' as ApprovalStatus)
                  ? 'bg-amber-500 text-white shadow-md'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              Pendientes
            </button>
            <button
              onClick={() => {
                if (statusFilter.includes('RECHAZADO' as ApprovalStatus)) {
                  setStatusFilter(statusFilter.filter(s => s !== 'RECHAZADO'));
                } else {
                  setStatusFilter([...statusFilter, 'RECHAZADO' as ApprovalStatus]);
                }
              }}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                statusFilter.includes('RECHAZADO' as ApprovalStatus)
                  ? 'bg-red-500 text-white shadow-md'
                  : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
              }`}
            >
              Rechazados
            </button>
            {statusFilter.length > 0 && (
              <button
                onClick={() => setStatusFilter([])}
                className="text-sm text-stone-500 hover:text-stone-700 underline"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <MapContainer
          center={[-27.4692, -58.8306]}
          zoom={13}
          style={{ height: '600px', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            url={import.meta.env.VITE_MAP_TILE_LAYER || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapViewComponent center={[-27.4692, -58.8306]} />
          {filteredFossils.map((fossil) => {
            // Imagen primaria: marcada como isPrimary, o la primera como fallback
            const popupImage =
              fossil.images?.find((img) => img.isPrimary) ?? fossil.images?.[0];
            return (
              <Marker
                key={fossil.id}
                position={[fossil.latitude, fossil.longitude]}
                icon={getMarkerIcon(fossil.status)}
              >
                <Popup>
                  <div className="p-3 min-w-[250px]">
                    <h3 className="font-bold text-earth-700 mb-2">{fossil.fossilTypeModel?.name || fossil.fossilType}</h3>
                    <div className="space-y-1 text-sm text-stone-600 mb-3">
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4" />
                        <span className="truncate">{fossil.address}</span>
                      </div>
                      <p><strong>Material:</strong> {fossil.materialTypeModel?.name || fossil.materialType}</p>
                      <p><strong>Registrado por:</strong> {fossil.user ? `${fossil.user.firstName} ${fossil.user.lastName}` : 'Anónimo'}</p>
                      <p><strong>Estado:</strong> {fossil.status}</p>
                    </div>
                    {popupImage ? (
                      <img
                        src={getImageUrl(popupImage.imagePath)}
                        alt={fossil.title}
                        className="rounded-lg mb-3 w-full h-auto"
                        style={{ maxHeight: '120px', objectFit: 'cover' }}
                        onError={(e) => {
                          e.currentTarget.src = getPlaceholderImageUrl();
                        }}
                      />
                    ) : (
                      <img
                        src={getPlaceholderImageUrl()}
                        alt={fossil.title}
                        className="rounded-lg mb-3 w-full h-auto"
                        style={{ maxHeight: '120px', objectFit: 'cover' }}
                      />
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/fossils/${fossil.id}`);
                      }}
                      className="btn-primary w-full flex items-center justify-center space-x-2 text-sm py-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Ver Detalle</span>
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {filteredFossils.length === 0 && (
        <div className="card text-center py-12">
          <MapPin className="w-16 h-16 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-600">
            {statusFilter.length === 0 
              ? `No hay fósiles ${canViewAllStatuses ? 'registrados' : 'aprobados'} para mostrar en el mapa.`
              : `No hay fósiles con los estados seleccionados para mostrar en el mapa.`
            }
          </p>
        </div>
      )}
    </div>
  );
};
