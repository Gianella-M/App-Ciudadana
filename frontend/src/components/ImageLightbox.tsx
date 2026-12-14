import React, { useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { FossilImage } from '../types';
import { getImageUrl, getPlaceholderImageUrl } from '../utils/imageUtils';

interface ImageLightboxProps {
  images: FossilImage[];
  title?: string;
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  title = 'Fósil',
  currentIndex,
  isOpen,
  onClose,
  onNavigate,
}) => {
  const total = images.length;
  
  const goPrev = useCallback(() => {
    onNavigate((currentIndex - 1 + total) % total);
  }, [currentIndex, total, onNavigate]);
  
  const goNext = useCallback(() => {
    onNavigate((currentIndex + 1) % total);
  }, [currentIndex, total, onNavigate]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      // The lightbox is itself a modal: consume the key so parent
      // dialogs (e.g. FossilDetailModal listening on window) don't
      // also close when the user presses Escape.
      e.stopPropagation();
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, goPrev, goNext, onClose]);

  if (!isOpen || total === 0) return null;

  const current = images[currentIndex];
  const showControls = total > 1;
  const isPlaceholder = current.id === 'placeholder';
  const imageSrc = isPlaceholder ? getPlaceholderImageUrl() : getImageUrl(current.imagePath);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
        aria-label="Cerrar"
      >
        <X className="w-8 h-8" />
      </button>

      {/* Image container */}
      <div 
        className="relative max-w-[90vw] max-h-[85vh] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageSrc}
          alt={`${title} - imagen ${currentIndex + 1}`}
          className="max-w-full max-h-[80vh] object-contain rounded-lg"
          onError={(e) => {
            e.currentTarget.src = getPlaceholderImageUrl();
          }}
        />
        
        {/* Caption */}
        <div className="mt-4 text-center">
          <p className="text-white/90 text-lg font-medium">
            {title}
          </p>
          {showControls && (
            <p className="text-white/60 text-sm mt-1">
              {currentIndex + 1} / {total}
            </p>
          )}
        </div>
      </div>

      {/* Navigation arrows */}
      {showControls && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            aria-label="Imagen anterior"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); goNext(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            aria-label="Imagen siguiente"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </>
      )}

      {/* Thumbnail strip */}
      {showControls && total > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 px-4 py-2 bg-black/50 rounded-full overflow-x-auto max-w-[90vw]">
          {images.map((img, idx) => {
            const isImgPlaceholder = img.id === 'placeholder';
            const thumbSrc = isImgPlaceholder ? getPlaceholderImageUrl() : getImageUrl(img.imagePath);
            return (
              <button
                key={img.id || idx}
                onClick={(e) => { e.stopPropagation(); onNavigate(idx); }}
                className={`flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-colors ${
                  idx === currentIndex ? 'border-nature-400' : 'border-transparent hover:border-white/50'
                }`}
              >
                <img
                  src={thumbSrc}
                  alt={`Miniatura ${idx + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = getPlaceholderImageUrl();
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
