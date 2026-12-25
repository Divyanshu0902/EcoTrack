export const STATUS_META = {
  SUBMITTED: {
    label: 'SUBMITTED',
    classes: 'bg-[#1A1A1A] text-[#F5F5EB] border-[#444444]',
  },
  SCHEDULED: {
    label: 'SCHEDULED',
    classes: 'bg-[#1A1A1A] text-[#D4FF00] border-[#D4FF00]/50',
  },
  COLLECTED: {
    label: 'COLLECTED',
    classes: 'bg-[#1A1A1A] text-[#D4FF00] border-[#D4FF00]',
  },
  AT_FACILITY: {
    label: 'AT FACILITY',
    classes: 'bg-[#222222] text-[#D4FF00] border-[#D4FF00]',
  },
  RECYCLED: {
    label: 'RECYCLED',
    classes: 'bg-[#D4FF00] text-[#080808] border-[#D4FF00]',
  },
  REUSED: {
    label: 'REUSED',
    classes: 'bg-[#D4FF00] text-[#080808] border-[#D4FF00]',
  },
  CANCELLED: {
    label: 'CANCELLED',
    classes: 'bg-[#1A1A1A] text-amber-300 border-amber-500/60',
  },
  REJECTED: {
    label: 'REJECTED',
    classes: 'bg-[#1A1A1A] text-rose-400 border-rose-500/60',
  },
};

export const HAZARD_META = {
  LOW: {
    label: 'LOW HAZARD',
    classes: 'bg-[#1A1A1A] text-[#F5F5EB] border-[#444444]',
  },
  MEDIUM: {
    label: 'MEDIUM HAZARD',
    classes: 'bg-[#1A1A1A] text-amber-300 border-amber-500/60',
  },
  HIGH: {
    label: 'HIGH HAZARD',
    classes: 'bg-[#1A1A1A] text-rose-400 border-rose-500/70',
  },
};

export const VERIFICATION_META = {
  SELF_REPORTED: {
    label: 'SUBMITTED (UNVERIFIED)',
    classes: 'bg-[#1A1A1A] text-[#888888] border-[#444444]',
  },
  OPERATOR_LOGGED: {
    label: 'OPERATOR LOGGED',
    classes: 'bg-[#1A1A1A] text-amber-300 border-amber-500/60',
  },
  FACILITY_CONFIRMED: {
    label: 'FACILITY CONFIRMED',
    classes: 'bg-[#1A1A1A] text-[#D4FF00] border-[#D4FF00]',
  },
  DEMO_SIMULATED: {
    label: 'DEMO — SIMULATED',
    classes: 'bg-[#222222] text-[#D4FF00] border-[#D4FF00]/60',
  },
};

export const REVIEW_STATUS_LABELS = {
  DRAFT_PLACEHOLDER: 'Draft Placeholder (Pending Official Source Review)',
  SOURCE_LINKED: 'Source Linked',
  HUMAN_REVIEWED: 'Human Reviewed',
};

export const CONDITION_OPTIONS = [
  { value: 'WORKING', label: 'Working' },
  { value: 'REPAIRABLE', label: 'Repairable' },
  { value: 'NON_WORKING', label: 'Non-working' },
  { value: 'DAMAGED', label: 'Damaged / Swollen' },
];

export const SOURCE_OPTIONS = [
  { value: 'INDIVIDUAL', label: 'Individual / Household' },
  { value: 'ORGANIZATION', label: 'Organization / School' },
  { value: 'COMPANY', label: 'Company / Office' },
];

export const CANCEL_REJECT_REASONS = [
  { value: 'REQUESTER_CANCELLED', label: 'Requester cancelled' },
  { value: 'OUT_OF_SERVICE_AREA', label: 'Outside service area' },
  { value: 'NO_SHOW', label: 'No-show during handoff window' },
  { value: 'UNACCEPTED_ITEM', label: 'Unaccepted item or condition' },
  { value: 'UNSAFE_CONDITION', label: 'Unsafe condition (requires specialist)' },
  { value: 'DUPLICATE_REQUEST', label: 'Duplicate request' },
  { value: 'OTHER', label: 'Other' },
];

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
