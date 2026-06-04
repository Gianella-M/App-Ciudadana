import React, { useCallback, useRef, useState } from 'react';
import { Camera, UploadCloud, X, ImageIcon } from 'lucide-react';
import type { FileValidationError } from '../utils/validation';
import {
  formatFileSize,
} from '../utils/format';

interface DropZoneProps {
  images: File[];
  onChange: (files: File[]) => void;
  errors?: FileValidationError[];
  maxFiles?: number;
}

/**
 * Componente de subida de imágenes con drag-and-drop nativo (HTML5) y
 * fallback de tap-to-add mediante <label> + <input type="file" multiple>.
 * - Muestra grilla de previews con nombre y tamaño.
 * - Cada preview tiene botón "quitar" individual.
 * - Resalta el área durante el arrastre.
 */
export const DropZone: React.FC<DropZoneProps> = ({
  images,
  onChange,
  errors = [],
  maxFiles = 5,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const remaining = maxFiles - images.length;
  const canAdd = remaining > 0;

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (canAdd) setIsDragOver(true);
  }, [canAdd]);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      if (!canAdd) return;
      const dropped = Array.from(e.dataTransfer.files);
      if (dropped.length > 0) {
        // Cap a remaining para no aceptar de más; validación final la hace el caller.
        onChange([...images, ...dropped].slice(0, maxFiles));
      }
    },
    [canAdd, images, maxFiles, onChange]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const picked = Array.from(e.target.files ?? []);
      if (picked.length > 0) {
        onChange([...images, ...picked].slice(0, maxFiles));
      }
      // Reset para permitir re-seleccionar el mismo archivo
      e.target.value = '';
    },
    [images, maxFiles, onChange]
  );

  const handleRemove = useCallback(
    (index: number) => {
      const next = images.filter((_, i) => i !== index);
      onChange(next);
    },
    [images, onChange]
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          'border-2 border-dashed rounded-lg p-6 text-center transition-colors',
          isDragOver
            ? 'border-amber-500 bg-amber-50'
            : 'border-stone-300 bg-stone-50',
          canAdd ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed',
        ].join(' ')}
        aria-label="Zona de subida de imágenes"
      >
        <input
          ref={inputRef}
          type="file"
          id="fossil-images"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          multiple
          onChange={handleInputChange}
          disabled={!canAdd}
          className="hidden"
        />
        <label
          htmlFor="fossil-images"
          className={canAdd ? 'cursor-pointer' : 'cursor-not-allowed'}
        >
          <div className="flex flex-col items-center space-y-2">
            {isDragOver ? (
              <UploadCloud className="w-12 h-12 text-amber-600" />
            ) : (
              <Camera className="w-12 h-12 text-stone-400" />
            )}
            <span className="text-stone-600 font-medium">
              {isDragOver
                ? 'Soltá las imágenes aquí'
                : canAdd
                ? 'Arrastrá imágenes o hacé click para subir'
                : `Máximo ${maxFiles} imágenes alcanzado`}
            </span>
            <span className="text-xs text-stone-400">
              JPEG, PNG o WebP · máx 5MB cada una · {images.length}/{maxFiles}
            </span>
          </div>
        </label>
      </div>

      {errors.length > 0 && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p className="font-medium mb-1">Algunas imágenes no se pudieron agregar:</p>
          <ul className="text-sm list-disc list-inside space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>
                <span className="font-mono">{err.file}</span>: {err.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {images.length > 0 && (
        <ul
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
          aria-label="Imágenes seleccionadas"
        >
          {images.map((file, index) => (
            <PreviewItem
              key={`${file.name}-${index}-${file.size}`}
              file={file}
              index={index}
              onRemove={handleRemove}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

interface PreviewItemProps {
  file: File;
  index: number;
  onRemove: (index: number) => void;
}

const PreviewItem: React.FC<PreviewItemProps> = ({ file, index, onRemove }) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');

  React.useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <li className="relative group border border-stone-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <button
        type="button"
        onClick={() => onRemove(index)}
        aria-label={`Quitar ${file.name}`}
        className="absolute top-1 right-1 z-10 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 shadow-md transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
      <div className="aspect-square bg-stone-100 flex items-center justify-center overflow-hidden">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={file.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <ImageIcon className="w-8 h-8 text-stone-400" />
        )}
      </div>
      <div className="p-2">
        <p className="text-xs font-medium text-stone-800 truncate" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-stone-500">{formatFileSize(file.size)}</p>
      </div>
    </li>
  );
};
