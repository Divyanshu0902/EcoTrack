import { useState } from 'react';
import { Cpu } from 'lucide-react';
import { getCategoryImage } from '../utils/categoryMedia.js';

/**
 * Consistent 4:3 dark-studio product image with graceful icon fallback.
 */
export function CategoryImage({ slug, name, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = getCategoryImage(slug);

  if (!src || failed) {
    return (
      <div
        className={`flex aspect-[4/3] w-full items-center justify-center bg-[#121212] text-[#444444] ${className}`}
      >
        <Cpu className="h-8 w-8" strokeWidth={1.25} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className={`aspect-[4/3] w-full overflow-hidden bg-[#121212] ${className}`}>
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
