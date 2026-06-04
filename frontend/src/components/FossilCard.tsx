import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, MapPin, Calendar, User as UserIcon } from 'lucide-react';
import { FossilRecord, ApprovalStatus } from '../types';

interface FossilCardProps {
  fossil: FossilRecord;
  showStatus?: boolean;
}

export const FossilCard: React.FC<FossilCardProps> = ({ fossil, showStatus = true }) => {
  const navigate = useNavigate();

  // Imagen primaria: la marcada como isPrimary, o la primera como fallback
  // (mantiene compatibilidad con fósiles sin el flag).
  const primaryImage =
    fossil.images?.find((img) => img.isPrimary) ?? fossil.images?.[0];

  const getStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case 'APROBADO':
        return <span className="badge-success">Aprobado</span>;
      case 'RECHAZADO':
        return <span className="badge-danger">Rechazado</span>;
      case 'PENDIENTE':
      default:
        return <span className="badge-warning">Pendiente</span>;
    }
  };

  return (
    <div className="card group">
      <div className="relative">
        {primaryImage && (
          <img
            src={`${import.meta.env.VITE_API_URL}/uploads/${primaryImage.imagePath}`}
            alt={fossil.title}
            className="w-full h-48 object-cover rounded-t-xl group-hover:scale-105 transition-transform duration-300"
          />
        )}
        {showStatus && (
          <div className="absolute top-3 right-3">
            {getStatusBadge(fossil.status)}
          </div>
        )}
      </div>
      <div className="pt-4">
        <h3 className="text-lg font-bold text-earth-700 mb-2">{fossil.fossilType}</h3>
        
        <div className="space-y-2 text-sm text-stone-600 mb-4">
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-stone-400" />
            <span className="truncate">{fossil.address}</span>
          </div>
          <div className="flex items-center space-x-2">
            <UserIcon className="w-4 h-4 text-stone-400" />
            <span>{fossil.user?.name || 'Anónimo'}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-stone-400" />
            <span>{new Date(fossil.createdAt).toLocaleDateString('es-ES')}</span>
          </div>
        </div>

        <button
          onClick={() => navigate(`/fossils/${fossil.id}`)}
          className="btn-secondary w-full flex items-center justify-center space-x-2"
        >
          <Eye className="w-4 h-4" />
          <span>Ver Detalle</span>
        </button>
      </div>
    </div>
  );
};
