import React from 'react';

export const LoadingSkeleton: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={`animate-pulse bg-stone-200 rounded ${className}`} />
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="card-plain">
      <LoadingSkeleton className="h-48 w-full mb-4 rounded-t-xl" />
      <LoadingSkeleton className="h-6 w-3/4 mb-2" />
      <LoadingSkeleton className="h-4 w-1/2 mb-4" />
      <LoadingSkeleton className="h-10 w-full" />
    </div>
  );
};

export const StatsCardSkeleton: React.FC = () => {
  return (
    <div className="card-plain">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <LoadingSkeleton className="h-5 w-24 mb-2" />
          <LoadingSkeleton className="h-10 w-16" />
        </div>
        <LoadingSkeleton className="h-16 w-16 rounded-xl" />
      </div>
    </div>
  );
};
