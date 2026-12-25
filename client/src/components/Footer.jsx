import { Link } from 'react-router-dom';
import { DemoBadge } from './Badges.jsx';

export function Footer() {
  return (
    <footer className="no-print border-t border-[#2A2A2A] bg-[#080808] text-[#888888]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display text-lg tracking-wider text-[#F5F5EB]">ECOTRACK</span>
          <DemoBadge label="PORTFOLIO MVP" />
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#888888]">
            Safe preparation &rarr; Structured intake &rarr; Verifiable handoff
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 font-mono text-[11px] uppercase tracking-wider">
          <Link to="/guide" className="hover:text-[#D4FF00]">
            Guide
          </Link>
          <Link to="/drop-off" className="hover:text-[#D4FF00]">
            Hubs
          </Link>
          <Link to="/submit" className="hover:text-[#D4FF00]">
            Submit
          </Link>
          <Link to="/track" className="hover:text-[#D4FF00]">
            Track
          </Link>
        </div>
      </div>
    </footer>
  );
}
