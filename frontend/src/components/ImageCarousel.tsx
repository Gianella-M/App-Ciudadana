import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { FossilImage } from '../types';
import { getImageUrl } from '../utils/imageUtils';

interface ImageCarouselProps {
  images: FossilImage[];
  title?: string;
}

/**
 * Carrusel de imágenes con navegación prev/next y soporte de teclado.
 * - Wrap-around: en la última imagen, "next" va a la primera.
 * - Si hay una sola imagen, oculta los controles.
 * - Si hay 0 imágenes, no se renderiza (responsabilidad del padre).
 */
export const ImageCarousel: React.FC<ImageCarouselProps> = ({ images, title }) => {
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
          alt={`${title || 'Fósil'} - imagen ${index + 1}`}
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
