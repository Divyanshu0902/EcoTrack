import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { HAZARD_META, STATUS_META, VERIFICATION_META } from '../utils/statusMeta.js';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status,
    classes: 'bg-[#1A1A1A] text-[#F5F5EB] border-[#444444]',
  };
  const isPositive = status === 'RECYCLED' || status === 'REUSED' || status === 'COLLECTED';
  const Icon = isPositive ? CheckCircle2 : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider uppercase ${meta.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function HazardBadge({ level }) {
  const meta = HAZARD_META[level] || {
    label: level,
    classes: 'bg-[#1A1A1A] text-[#F5F5EB] border-[#444444]',
  };
  const Icon = level === 'HIGH' ? ShieldAlert : AlertTriangle;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider uppercase ${meta.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function VerificationBadge({ level }) {
  const meta = VERIFICATION_META[level] || {
    label: level,
    classes: 'bg-[#1A1A1A] text-[#888888] border-[#444444]',
  };
  const Icon = level === 'FACILITY_CONFIRMED' ? ShieldCheck : Sparkles;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider uppercase ${meta.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function DemoBadge({ label = 'DEMO' }) {
  return (
    <span className="inline-flex items-center border border-[#D4FF00]/60 bg-[#080808] px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-[#D4FF00] uppercase">
      {label}
    </span>
  );
}
