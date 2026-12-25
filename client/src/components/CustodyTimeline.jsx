import { StatusBadge, VerificationBadge } from './Badges.jsx';
import { formatDateTime } from '../utils/statusMeta.js';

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
    <ol className="relative space-y-6 border-l border-[#2C2C2C] pl-6">
      {events.map((event, idx) => {
        const isLatest = idx === events.length - 1;
        return (
          <li key={`${event.toStatus}-${event.createdAt}-${idx}`} className="relative">
            <span
              className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 bg-[#080808] ${
                isLatest ? 'border-[#D4FF00]' : 'border-[#666666]'
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={event.toStatus} />
              <span className="font-mono text-[11px] text-[#888888]">
                {formatDateTime(event.createdAt)}
              </span>
            </div>
            <div className="mt-2">
              <VerificationBadge level={event.verificationLevel} />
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
