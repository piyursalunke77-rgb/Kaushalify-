import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

interface MediaFallbackProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const MediaFallback: React.FC<MediaFallbackProps> = ({
  src,
  alt,
  className,
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-violet-950/80 via-[#0E1730] to-cyan-950/60 border border-white/10 text-slate-300',
          className
        )}
        aria-label={alt}
      >
        <ShieldCheck className="h-6 w-6 text-cyan-300/80" />
        {fallbackLabel && <span className="text-xs font-medium text-center px-3">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
};
