import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color?: 'earth' | 'nature' | 'amber' | 'stone';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  icon: Icon,
  color = 'earth',
  trend,
}) => {
  const colorClasses = {
    earth: 'bg-earth-100 text-earth-600',
    nature: 'bg-nature-100 text-nature-600',
    amber: 'bg-amber-100 text-amber-600',
    stone: 'bg-stone-100 text-stone-600',
  };

  return (
    <div className="card-plain">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-stone-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-stone-900">{value}</p>
          {trend && (
            <p className={`text-sm mt-2 ${trend.isPositive ? 'text-nature-600' : 'text-red-600'}`}>
              {trend.isPositive ? '+' : ''}{trend.value}%
            </p>
          )}
        </div>
        <div className={`p-4 rounded-xl ${colorClasses[color]}`}>
          <Icon className="w-8 h-8" />
        </div>
      </div>
    </div>
  );
};
