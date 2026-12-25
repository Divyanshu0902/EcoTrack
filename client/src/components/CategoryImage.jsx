import { useState } from 'react';
import { Cpu } from 'lucide-react';
import { getCategoryImage } from '../utils/categoryMedia.js';

/**
 * Consistent 4:3 category visual with graceful icon fallback.
 * Supports 'photo' (Guide dark-studio photography) and 'line' (Submit technical line art).
 */
export function CategoryImage({ slug, name, variant = 'photo', className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = getCategoryImage(slug, variant);
  const isLine = variant === 'line';

  if (!src || failed) {
    return (
      <div
        className={`flex aspect-[4/3] w-full items-center justify-center ${
          isLine ? 'bg-[#0A0A0A]' : 'bg-[#121212]'
        } text-[#444444] ${className}`}
      >
        <Cpu className="h-8 w-8" strokeWidth={1.25} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`aspect-[4/3] w-full overflow-hidden ${
        isLine ? 'bg-[#0A0A0A] p-2' : 'bg-[#121212]'
      } ${className}`}
    >
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.03] ${
          isLine ? 'object-contain' : 'object-cover'
        }`}
      />
    </div>
  );
}
