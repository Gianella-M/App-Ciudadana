import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, ZoomIn } from 'lucide-react';
import { FossilImage } from '../types';
import { getImageUrl, getPlaceholderImageUrl } from '../utils/imageUtils';
import { ImageLightbox } from './ImageLightbox';

interface ImageCarouselProps {
  images: FossilImage[];
  title?: string;
}

/**
 * Carrusel de imágenes con navegación prev/next y soporte de teclado.
 * - Wrap-around: en la última imagen, "next" va a la primera.
 * - Si hay una sola imagen, oculta los controles.
 * - Si hay 0 imágenes, muestra una imagen placeholder.
 */
export const ImageCarousel: React.FC<ImageCarouselProps> = ({ images, title }) => {
  // Si no hay imágenes, usar placeholder como si fuera una sola imagen
  const displayImages = images.length === 0 
    ? [{ id: 'placeholder', imagePath: '', isPrimary: true }] as FossilImage[]
    : images;
  
  const total = displayImages.length;
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Clamp defensivo: si la longitud cambia, no permitir índices fuera de rango.
  useEffect(() => {
    setIndex((i) => Math.max(0, Math.min(i, total - 1)));
  }, [total]);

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

  const current = displayImages[index];
  const showControls = total > 1;
  const isPlaceholder = current.id === 'placeholder';
  const imageSrc = isPlaceholder ? getPlaceholderImageUrl() : getImageUrl(current.imagePath);

  return (
    <>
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
          className="relative focus:outline-none focus:ring-2 focus:ring-amber-500 rounded-lg group"
          tabIndex={0}
          role="region"
          aria-label="Carrusel de imágenes del fósil"
          onKeyDown={onKeyDown}
        >
          <div
            className="relative cursor-pointer bg-stone-100 rounded-lg overflow-hidden"
            onClick={() => setLightboxOpen(true)}
            style={{ minHeight: '384px' }}
          >
            <img
              src={imageSrc}
              alt={`${title || 'Fósil'} - imagen ${index + 1}`}
              className="rounded-lg w-full h-96 object-contain"
              onError={(e) => {
                e.currentTarget.src = getPlaceholderImageUrl();
              }}
            />
            {/* Zoom overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center">
              <ZoomIn className="w-10 h-10 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
            </div>
          </div>
          {showControls && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goPrev(); }}
                aria-label="Imagen anterior"
                className="absolute top-1/2 left-2 -translate-y-1/2 bg-white/90 hover:bg-white text-[#292524] rounded-full p-2 shadow-md transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goNext(); }}
                aria-label="Imagen siguiente"
                className="absolute top-1/2 right-2 -translate-y-1/2 bg-white/90 hover:bg-white text-[#292524] rounded-full p-2 shadow-md transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Lightbox modal */}
      <ImageLightbox
        images={images}
        title={title}
        currentIndex={index}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onNavigate={setIndex}
      />
    </>
  );
};
