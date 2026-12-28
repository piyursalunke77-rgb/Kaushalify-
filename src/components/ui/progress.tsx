import * as React from 'react';
import { cn } from '../../lib/utils';

interface ProgressProps {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  className,
  barClassName,
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-white/10', className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <div
        className={cn(
          'h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-transform duration-300 ease-out origin-left',
          barClassName
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
