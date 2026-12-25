import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { subscribeColdStart } from '../services/api.js';

export function ColdStartBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return subscribeColdStart(setVisible);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print border-b border-[#D4FF00]/50 bg-[#1A1A1A] px-4 py-2.5 font-mono text-xs text-[#F5F5EB]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
        <Clock className="h-3.5 w-3.5 shrink-0 text-[#D4FF00]" aria-hidden="true" />
        <span>
          Waking backend service from free-tier standby &mdash; initial request may take a few seconds.
        </span>
      </div>
    </div>
  );
}
