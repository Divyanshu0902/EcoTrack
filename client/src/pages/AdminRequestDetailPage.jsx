import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Lock,
  X,
} from 'lucide-react';
import { fetchAdminRequestDetail, updateAdminRequestStatus } from '../services/adminApi.js';
import { DemoBadge, HazardBadge, StatusBadge, VerificationBadge } from '../components/Badges.jsx';
import { CANCEL_REJECT_REASONS, STATUS_META, formatDateTime } from '../utils/statusMeta.js';

export function AdminRequestDetailPage() {
  const { id } = useParams();
  const dialogRef = useRef(null);

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  // Modal form state
  const [toStatus, setToStatus] = useState('');
  const [verificationLevel, setVerificationLevel] = useState('OPERATOR_LOGGED');
  const [reasonCode, setReasonCode] = useState('');
  const [hubOrFacility, setHubOrFacility] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [scheduledWindow, setScheduledWindow] = useState('');
  const [actualWeightKg, setActualWeightKg] = useState('');
  const [publicNote, setPublicNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminRequestDetail(id);
      setRequest(data);
    } catch (err) {
      setError(err.message || 'Could not load request details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  function openStatusModal() {
    if (!request?.allowedNextStatuses?.length) return;
    const defaultNext = request.allowedNextStatuses[0];
    setToStatus(defaultNext);
    setVerificationLevel(request.isDemo ? 'DEMO_SIMULATED' : 'OPERATOR_LOGGED');
    setReasonCode('');
    setHubOrFacility(request.hub?.name || '');
    setEvidenceRef('');
    setScheduledWindow(request.scheduledWindow || '');
    setActualWeightKg(request.actualWeightKg != null ? String(request.actualWeightKg) : '');
    setPublicNote('');
    setInternalNote('');
    setModalError('');
    dialogRef.current?.showModal();
  }

  function closeStatusModal() {
    dialogRef.current?.close();
  }

  const requiresReason = toStatus === 'CANCELLED' || toStatus === 'REJECTED';

  async function handleStatusSubmit(event) {
    event.preventDefault();
    setModalError('');

    if (requiresReason && !reasonCode) {
      setModalError('Select a reason code when cancelling or rejecting a request.');
      return;
    }

    if (requiresReason && internalNote.trim().length < 5) {
      setModalError('Enter an internal note (at least 5 characters) when cancelling or rejecting a request.');
      return;
    }

    if (verificationLevel === 'FACILITY_CONFIRMED' && !evidenceRef.trim()) {
      setModalError('Provide a facility evidence reference for Facility-Confirmed updates.');
      return;
    }

    const payload = {
      toStatus,
      verificationLevel,
      hubOrFacility: hubOrFacility.trim() || undefined,
      evidenceRef: evidenceRef.trim() || undefined,
      reasonCode: requiresReason ? reasonCode : undefined,
      scheduledWindow: scheduledWindow.trim() || undefined,
      actualWeightKg: actualWeightKg !== '' ? Number(actualWeightKg) : undefined,
      publicNote: publicNote.trim() || undefined,
      internalNote: internalNote.trim() || undefined,
    };

    setSubmitting(true);
    try {
      await updateAdminRequestStatus(id, payload);
      closeStatusModal();
      setSuccessBanner(`Status updated to ${STATUS_META[toStatus]?.label || toStatus}.`);
      await loadDetail();
    } catch (err) {
      setModalError(err.message || 'Status update failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs uppercase tracking-wider text-[#888888] sm:px-6">
        Loading request details&hellip;
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#D4FF00] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Admin Dashboard
        </Link>
        <div
          role="alert"
          className="mt-4 border border-rose-500/70 bg-[#1A1A1A] p-4 font-mono text-xs text-rose-300"
        >
          {error || 'Request not found.'}
        </div>
      </div>
    );
  }

  const allowedNext = request.allowedNextStatuses || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A2A2A] pb-5">
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Operations Overview</span>
        </Link>

        <button
          type="button"
          onClick={openStatusModal}
          disabled={allowedNext.length === 0}
          className="inline-flex items-center gap-2 bg-[#D4FF00] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.14em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00] disabled:cursor-not-allowed disabled:bg-[#2A2A2A] disabled:text-[#888888]"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>{allowedNext.length > 0 ? 'Update Custody Status' : 'Terminal Status Reached'}</span>
        </button>
      </div>

      {request.isDemo && (
        <div className="mt-5 flex items-start gap-2.5 border border-[#D4FF00]/50 bg-[#1A1A1A] p-4 font-mono text-xs text-[#F5F5EB]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF00]" aria-hidden="true" />
          <span>
            <strong className="text-[#D4FF00]">DEMO RECORD:</strong> Seeded demonstration data.
            Outcomes logged here are labeled DEMO_SIMULATED and do not represent physical recycling.
          </span>
        </div>
      )}

      {successBanner && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 border border-[#D4FF00] bg-[#1A1A1A] p-4 font-mono text-xs text-[#D4FF00]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Main Summary + Admin-Only PII */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="border border-[#2A2A2A] bg-[#1A1A1A] p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-[#F5F5EB]">{request.referenceCode}</h1>
            {request.isDemo && <DemoBadge />}
            <StatusBadge status={request.status} />
            <HazardBadge level={request.itemType?.hazardLevel || 'LOW'} />
          </div>

          <dl className="mt-6 grid gap-4 border-t border-[#2A2A2A] pt-5 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-mono text-[#888888] uppercase">Item Type</dt>
              <dd className="mt-1 text-sm font-semibold text-[#F5F5EB]">{request.itemType?.name}</dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Quantity &amp; Condition</dt>
              <dd className="mt-1 text-sm text-[#F5F5EB]">
                {request.quantity} × ({request.condition})
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Intake Method &amp; Source</dt>
              <dd className="mt-1 font-mono text-[#F5F5EB]">
                {request.intakeMethod === 'DROP_OFF' ? 'DROP-OFF' : 'PICKUP'} · {request.sourceType}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Assigned Hub</dt>
              <dd className="mt-1 text-[#F5F5EB]">
                {request.hub?.name || 'Not assigned (Pickup)'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Scheduled Window</dt>
              <dd className="mt-1 font-mono text-[#F5F5EB]">{request.scheduledWindow || '—'}</dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Actual Weight (kg)</dt>
              <dd className="mt-1 font-mono text-[#F5F5EB]">
                {request.actualWeightKg != null ? `${request.actualWeightKg} kg` : '—'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Submitted At</dt>
              <dd className="mt-1 font-mono text-[#F5F5EB]">{formatDateTime(request.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Last Updated</dt>
              <dd className="mt-1 font-mono text-[#F5F5EB]">{formatDateTime(request.updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <aside className="border border-amber-500/60 bg-[#1A1A1A] p-6">
          <div className="flex items-center gap-2 text-amber-300">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-mono text-xs font-bold tracking-wider uppercase">
              PRIVATE SUBMITTER DETAILS
            </h2>
          </div>
          <p className="mt-1 font-mono text-[11px] text-[#888888]">
            Restricted to authenticated admins. Never exposed on /track.
          </p>

          <dl className="mt-5 space-y-3 border-t border-[#2A2A2A] pt-4 text-xs">
            <div>
              <dt className="font-mono text-[#888888] uppercase">Name</dt>
              <dd className="mt-0.5 font-semibold text-[#F5F5EB]">{request.submitterName}</dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Email</dt>
              <dd className="mt-0.5 break-all font-mono text-[#F5F5EB]">
                {request.submitterEmail || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Phone</dt>
              <dd className="mt-0.5 font-mono text-[#F5F5EB]">
                {request.contactPhone || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Pickup Area</dt>
              <dd className="mt-0.5 text-[#F5F5EB]">{request.pickupArea || '—'}</dd>
            </div>
            <div>
              <dt className="font-mono text-[#888888] uppercase">Submitter Notes</dt>
              <dd className="mt-0.5 text-[#F5F5EB]">{request.submitterNotes || '—'}</dd>
            </div>
          </dl>
        </aside>
      </div>

      {/* Full Admin Custody Audit Trail */}
      <section className="mt-6 border border-[#2A2A2A] bg-[#1A1A1A] p-6">
        <h2 className="font-display text-3xl tracking-wide text-[#F5F5EB] uppercase">
          CUSTODY EVENT AUDIT TRAIL
        </h2>
        <p className="mt-1 font-mono text-[11px] text-[#888888] uppercase">
          Append-only history including admin actor identities and internal operational notes.
        </p>

        <ol className="mt-6 space-y-4 border-l border-[#444444] pl-6">
          {(request.custodyEvents || []).map((ev) => (
            <li key={ev.id} className="relative border border-[#2A2A2A] bg-[#080808] p-4">
              <span
                className="absolute -left-[29px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[#D4FF00] bg-[#080808]"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center gap-2">
                {ev.fromStatus ? (
                  <span className="font-mono text-xs text-[#888888]">
                    {STATUS_META[ev.fromStatus]?.label || ev.fromStatus} &rarr;
                  </span>
                ) : null}
                <StatusBadge status={ev.toStatus} />
                <VerificationBadge level={ev.verificationLevel} />
                <span className="font-mono text-[11px] text-[#888888]">
                  {formatDateTime(ev.createdAt)}
                </span>
              </div>

              <div className="mt-3 grid gap-1 font-mono text-xs text-[#888888] sm:grid-cols-2">
                {ev.actorUser?.email && (
                  <p>
                    <span className="text-[#F5F5EB]">ACTOR:</span> {ev.actorUser.email}
                  </p>
                )}
                {ev.hubOrFacility && (
                  <p>
                    <span className="text-[#F5F5EB]">LOCATION:</span> {ev.hubOrFacility}
                  </p>
                )}
                {ev.evidenceRef && (
                  <p>
                    <span className="text-[#F5F5EB]">EVIDENCE REF:</span>{' '}
                    <code className="text-[#D4FF00]">{ev.evidenceRef}</code>
                  </p>
                )}
                {ev.reasonCode && (
                  <p>
                    <span className="text-[#F5F5EB]">REASON CODE:</span> {ev.reasonCode}
                  </p>
                )}
              </div>

              {ev.publicNote && (
                <p className="mt-2.5 text-sm text-[#F5F5EB]/90">
                  <span className="font-mono text-xs uppercase text-[#888888]">Public note: </span>
                  {ev.publicNote}
                </p>
              )}
              {ev.internalNote && (
                <p className="mt-2 border border-amber-500/40 bg-[#1A1A1A] px-3 py-2 font-mono text-xs text-amber-200">
                  <strong>INTERNAL (ADMIN-ONLY):</strong> {ev.internalNote}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Native <dialog> Modal for Custody Transition */}
      <dialog
        ref={dialogRef}
        aria-labelledby="status-modal-title"
        className="m-auto w-full max-w-lg border border-[#444444] bg-[#1A1A1A] p-0 text-[#F5F5EB] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#2A2A2A] px-6 py-4">
          <h2 id="status-modal-title" className="font-display text-2xl tracking-wide uppercase">
            UPDATE CUSTODY STATUS
          </h2>
          <button
            type="button"
            onClick={closeStatusModal}
            aria-label="Close modal"
            className="border border-[#2A2A2A] p-1.5 text-[#888888] hover:border-[#D4FF00] hover:text-[#F5F5EB]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleStatusSubmit} className="space-y-4 px-6 py-5" noValidate>
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2 border border-rose-500/70 bg-[#080808] p-3 font-mono text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-to-status"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Next Status
              </label>
              <select
                id="modal-to-status"
                value={toStatus}
                onChange={(e) => setToStatus(e.target.value)}
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
              >
                {allowedNext.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_META[st]?.label || st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-verification"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Verification Level
              </label>
              <select
                id="modal-verification"
                value={verificationLevel}
                onChange={(e) => setVerificationLevel(e.target.value)}
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
              >
                <option value="OPERATOR_LOGGED">Operator Logged</option>
                <option value="FACILITY_CONFIRMED">Facility Confirmed (Ref Required)</option>
                {request.isDemo && <option value="DEMO_SIMULATED">DEMO Simulated</option>}
              </select>
            </div>
          </div>

          {requiresReason && (
            <div>
              <label
                htmlFor="modal-reason"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Cancellation / Rejection Reason <span className="text-rose-400">*</span>
              </label>
              <select
                id="modal-reason"
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                required
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
              >
                <option value="">Select reason…</option>
                {CANCEL_REJECT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-hub"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Hub or Facility Name
              </label>
              <input
                id="modal-hub"
                type="text"
                value={hubOrFacility}
                onChange={(e) => setHubOrFacility(e.target.value)}
                placeholder="e.g., Central Demo Hub"
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 text-sm text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="modal-evidence"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Evidence Ref {verificationLevel === 'FACILITY_CONFIRMED' ? <span className="text-rose-400">*</span> : null}
              </label>
              <input
                id="modal-evidence"
                type="text"
                value={evidenceRef}
                onChange={(e) => setEvidenceRef(e.target.value)}
                placeholder="Manifest or receipt ID"
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-window"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Scheduled Window (optional)
              </label>
              <input
                id="modal-window"
                type="text"
                value={scheduledWindow}
                onChange={(e) => setScheduledWindow(e.target.value)}
                placeholder="e.g., Sat 10:00–13:00"
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 text-sm text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="modal-weight"
                className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
              >
                Actual Weight kg (optional)
              </label>
              <input
                id="modal-weight"
                type="number"
                step="0.01"
                min="0"
                value={actualWeightKg}
                onChange={(e) => setActualWeightKg(e.target.value)}
                placeholder="0.00"
                className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-public-note"
              className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
            >
              Public Custody Note (visible on /track)
            </label>
            <textarea
              id="modal-public-note"
              rows={2}
              value={publicNote}
              onChange={(e) => setPublicNote(e.target.value)}
              placeholder="Do not include personal names, phones, or addresses."
              className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 text-sm text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="modal-internal-note"
              className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
            >
              Internal Note (admin-only){requiresReason ? <span className="text-rose-400"> *</span> : null}
            </label>
            <textarea
              id="modal-internal-note"
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Operator coordination or verification notes."
              className="mt-1 block w-full border border-[#444444] bg-[#080808] px-3 py-2 text-sm text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#2A2A2A] pt-4">
            <button
              type="button"
              onClick={closeStatusModal}
              className="border border-[#444444] bg-[#080808] px-4 py-2 font-mono text-xs font-semibold uppercase text-[#F5F5EB] hover:border-[#D4FF00]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#D4FF00] px-5 py-2 font-mono text-xs font-bold uppercase text-[#080808] hover:bg-[#B8DF00] disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Confirm Status Update'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
