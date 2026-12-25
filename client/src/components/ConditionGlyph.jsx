/**
 * Minimalist technical line-art SVG glyphs matching the Submit category line-art system.
 * Uses pure strokes with no fills, gradients, or heavy decoration.
 */
export function ConditionGlyph({ value, selected }) {
  const stroke = selected ? '#D4FF00' : '#7A7A73';
  const secondary = selected ? '#D4FF00' : '#4A4A46';

  switch (value) {
    case 'WORKING':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="11" stroke={stroke} strokeWidth="1.4" />
          <path d="M13 18.5L16.5 22L23.5 14.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'REPAIRABLE':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <path
            d="M22.5 8.5A6.5 6.5 0 0 0 13.8 17.2L8.5 22.5L13.5 27.5L18.8 22.2A6.5 6.5 0 0 0 27.5 13.5L23.5 17.5L18.5 12.5L22.5 8.5Z"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'NON_WORKING':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="10" cy="18" r="3" stroke={stroke} strokeWidth="1.4" />
          <circle cx="26" cy="18" r="3" stroke={stroke} strokeWidth="1.4" />
          <line x1="13" y1="18" x2="15.5" y2="18" stroke={secondary} strokeWidth="1.4" strokeLinecap="round" />
          <line x1="20.5" y1="18" x2="23" y2="18" stroke={secondary} strokeWidth="1.4" strokeLinecap="round" />
          <line x1="15.5" y1="22" x2="20.5" y2="14" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'DAMAGED':
    default:
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <rect x="11" y="9" width="14" height="20" rx="2" stroke={stroke} strokeWidth="1.4" />
          <rect x="15" y="6" width="6" height="3" stroke={secondary} strokeWidth="1.2" />
          <path d="M19 14L15.5 19H20.5L17 24" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
