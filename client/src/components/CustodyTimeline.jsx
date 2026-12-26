import { ShieldCheck, Sparkles } from 'lucide-react';
import { StatusBadge } from './Badges.jsx';
import { VERIFICATION_META, formatDateTime } from '../utils/statusMeta.js';

/**
 * Renders the privacy-safe public chain-of-custody timeline.
 * Never displays internal notes or staff identities.
 */
export function CustodyTimeline({ events = [] }) {
  if (!events.length) {
    return (
      <p className="font-mono text-xs uppercase tracking-wider text-[#888888]">
        No custody events recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-[#242424] pl-7">
      {events.map((event, idx) => {
        const isLatest = idx === events.length - 1;
        const verMeta =
          event.verificationLevel === 'DEMO_SIMULATED'
            ? null
            : VERIFICATION_META[event.verificationLevel];
        const VerIcon = event.verificationLevel === 'FACILITY_CONFIRMED' ? ShieldCheck : Sparkles;
        const verColor =
          event.verificationLevel === 'FACILITY_CONFIRMED'
            ? 'text-[#D4FF00]'
            : event.verificationLevel === 'OPERATOR_LOGGED'
              ? 'text-amber-300'
              : 'text-[#777777]';

        return (
          <li key={`${event.toStatus}-${event.createdAt}-${idx}`} className="relative">
            <span
              className={`absolute -left-[36px] top-1 h-3.5 w-3.5 rounded-full border-2 bg-[#0D0D0D] ${
                isLatest ? 'border-[#D4FF00]' : 'border-[#555555]'
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={event.toStatus} />
                <span className="font-mono text-[11px] text-[#888888]">
                  {formatDateTime(event.createdAt)}
                </span>
              </div>
              {verMeta && (
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[10px] tracking-wider uppercase ${verColor}`}
                >
                  <VerIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {event.verificationLevel === 'SELF_REPORTED' ? 'Unverified' : verMeta.label}
                  </span>
                </span>
              )}
            </div>
            {event.hubOrFacility && (
              <p className="mt-2 font-mono text-xs text-[#F5F5EB]/85">
                {event.hubOrFacility}
              </p>
            )}
            {event.evidenceRef && (
              <p className="mt-1 font-mono text-[11px] text-[#888888]">
                REF: <code className="text-[#D4FF00]">{event.evidenceRef}</code>
              </p>
            )}
            {event.publicNote && (
              <p className="mt-1.5 text-sm leading-6 text-[#888888]">{event.publicNote}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
