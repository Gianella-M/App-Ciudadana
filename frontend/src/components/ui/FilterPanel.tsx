import React from 'react';
import { Filter, X } from 'lucide-react';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterGroup {
  label: string;
  options: FilterOption[];
  selected: string;
  onChange: (value: string) => void;
}

interface FilterPanelProps {
  filters: FilterGroup[];
  onClear: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onClear,
  isOpen,
  onToggle,
}) => {
  return (
    <div className="card-plain mb-6">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={onToggle}
          className="flex items-center space-x-2 text-stone-700 hover:text-earth-600 transition-colors"
        >
          <Filter className="w-5 h-5" />
          <span className="font-medium">Filtros</span>
        </button>
        <button
          onClick={onClear}
          className="flex items-center space-x-1 text-sm text-stone-500 hover:text-stone-700 transition-colors"
        >
          <X className="w-4 h-4" />
          <span>Limpiar</span>
        </button>
      </div>
      
      {isOpen && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filters.map((filter, index) => (
            <div key={index}>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                {filter.label}
              </label>
              <select
                value={filter.selected}
                onChange={(e) => filter.onChange(e.target.value)}
                className="input-field"
              >
                <option value="">Todos</option>
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
