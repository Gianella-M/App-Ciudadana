import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Search,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { FossilRecord } from '../types';
import { getImageUrl, getPlaceholderImageUrl } from '../utils/imageUtils';
import { FossilDetailModal } from './FossilDetailModal';
import { EmptyState } from './ui/EmptyState';
import { CardSkeleton } from './ui/LoadingSkeleton';
import { SearchBar } from './ui/SearchBar';

const PAGE_SIZE = 10;

/**
 * Read-only panel listing fossils rejected by experts, for the
 * SUPER_ADMIN dashboard. Backed by GET /api/admin/fossils/rejected.
 *
 * Each item exposes `fossil.rejection` — the Validation record that
 * produced the current RECHAZADO status (null when the fossil has no
 * associated validation).
 *
 * The detail view is a centered modal (Escape / backdrop click to
 * close). It is strictly read-only: no restore/edit actions.
 */
export const RejectedFossilsPanel: React.FC = () => {
  const [fossils, setFossils] = useState<FossilRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selected, setSelected] = useState<FossilRecord | null>(null);

  // Debounce the free-text search before hitting the API.
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [searchInput]);

  const loadFossils = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminService.getRejectedFossils({
        page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setFossils(result.data || []);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err: any) {
      console.error('Error loading rejected fossils:', err);
      setError(err.response?.data?.message || 'Error al cargar los fósiles rechazados');
      setFossils([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, dateFrom, dateTo]);

  useEffect(() => {
    void loadFossils();
  }, [loadFossils]);

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const formatDate = (value?: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const expertName = (fossil: FossilRecord) => {
    const expert = fossil.rejection?.expert;
    if (!expert) return 'No registrado';
    return `${expert.firstName} ${expert.lastName}`;
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-bold text-earth-700 mb-4 flex items-center gap-2">
          <XCircle className="w-5 h-5 text-red-600" />
          Fósiles Rechazados
        </h2>
        <p className="text-stone-600 mb-4">
          Hallazgos rechazados durante la validación por expertos. Total:{' '}
          <span className="font-bold text-red-600">{total}</span>
        </p>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Buscar por título, dirección, ciudad o comentario..."
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-stone-600 whitespace-nowrap">Rechazo desde</label>
            <input
              type="date"
              className="input-field"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-stone-600 whitespace-nowrap">Hasta</label>
            <input
              type="date"
              className="input-field"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <button
            onClick={clearFilters}
            className="btn-secondary whitespace-nowrap"
          >
            Limpiar
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 mb-4"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid md:grid-cols-2 gap-6">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : fossils.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No se encontraron fósiles rechazados"
            description="No hay registros que coincidan con los filtros aplicados"
            action={{ label: 'Limpiar filtros', onClick: clearFilters }}
          />
        ) : (
          <>
            <div className="grid md:grid-cols-2 gap-6">
              {fossils.map((fossil) => {
                const primaryImage =
                  fossil.images?.find((img) => img.isPrimary) ?? fossil.images?.[0];
                return (
                  <div key={fossil.id} className="card group flex flex-col">
                    <div className="relative">
                      <img
                        src={primaryImage ? getImageUrl(primaryImage.imagePath) : getPlaceholderImageUrl()}
                        alt={fossil.title || 'Fósil rechazado'}
                        className="w-full h-44 object-cover rounded-t-xl"
                        onError={(e) => {
                          e.currentTarget.src = getPlaceholderImageUrl();
                        }}
                      />
                      <div className="absolute top-3 right-3">
                        <span className="badge-danger">Rechazado</span>
                      </div>
                    </div>
                    <div className="pt-4 space-y-2 text-sm flex-1">
                      <h3 className="text-lg font-bold text-earth-700">
                        {fossil.title || fossil.fossilTypeModel?.name || 'Sin título'}
                      </h3>
                      <p className="text-stone-500">
                        {fossil.fossilTypeModel?.name || 'Tipo no especificado'}
                      </p>
                      <div className="flex items-center space-x-2 text-stone-600">
                        <UserIcon className="w-4 h-4 text-stone-400" />
                        <span>
                          {fossil.user
                            ? `${fossil.user.firstName} ${fossil.user.lastName}`
                            : 'Anónimo'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-stone-600">
                        <MapPin className="w-4 h-4 text-stone-400" />
                        <span className="truncate">
                          {fossil.address}
                          {fossil.city ? `, ${fossil.city}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-stone-600">
                        <Calendar className="w-4 h-4 text-stone-400" />
                        <span>Registrado: {formatDate(fossil.createdAt)}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-stone-600">
                        <Calendar className="w-4 h-4 text-red-400" />
                        <span>
                          Rechazado:{' '}
                          {fossil.rejection?.validatedAt
                            ? formatDate(fossil.rejection.validatedAt)
                            : 'Sin registro'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500">
                        Experto:{' '}
                        <span className="font-medium text-stone-700">
                          {expertName(fossil)}
                        </span>
                      </p>
                      {fossil.rejection?.comment ? (
                        <p className="text-xs text-stone-600 bg-stone-50 rounded-lg p-2 line-clamp-2">
                          “{fossil.rejection.comment}”
                        </p>
                      ) : (
                        <p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-2">
                          Sin información de rechazo disponible
                        </p>
                      )}
                      <button
                        onClick={() => setSelected(fossil)}
                        className="btn-secondary w-full flex items-center justify-center space-x-2 mt-2"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Ver detalle</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-stone-600">
                  Página {page} de {totalPages} — {total} registros
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="btn-secondary flex items-center space-x-1 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="btn-secondary flex items-center space-x-1 disabled:opacity-50"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail modal — shared read-only component */}
      <FossilDetailModal
        fossil={selected}
        onClose={() => setSelected(null)}
        title="Detalle del hallazgo rechazado"
      />
    </div>
  );
};
