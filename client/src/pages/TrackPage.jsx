import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, ShieldCheck } from 'lucide-react';
import pcbCloseupImg from '../assets/pcb-closeup.jpg';
import { lookupTracking } from '../services/publicApi.js';
import { CustodyTimeline } from '../components/CustodyTimeline.jsx';
import { QrScanner } from '../components/QrScanner.jsx';
import { DemoBadge, HazardBadge, StatusBadge } from '../components/Badges.jsx';

const ECO_REFERENCE_PATTERN = /^ECO-\d{2}-[A-Z0-9]{4,8}$/i;

function getProgressStage(status) {
  if (status === 'RECYCLED' || status === 'REUSED') return 4;
  if (status === 'AT_FACILITY') return 3;
  if (status === 'COLLECTED') return 2;
  if (status === 'CANCELLED' || status === 'REJECTED') return 0;
  return 1; // SUBMITTED or SCHEDULED
}

export function TrackPage() {
  const location = useLocation();
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);

  const runLookup = useCallback(async (rawToken) => {
    const token = String(rawToken || '').trim();
    setError('');

    if (!token) {
      setError('Paste your private tracking token or scan your EcoTrack QR label.');
      return;
    }

    if (ECO_REFERENCE_PATTERN.test(token)) {
      setRecord(null);
      setError(
        'Short reference codes (ECO-...) cannot unlock tracking records for privacy protection. Please use your full private tracking link or scan the QR label.'
      );
      return;
    }

    setLoading(true);
    try {
      const data = await lookupTracking(token);
      setRecord(data);
    } catch (err) {
      setRecord(null);
      setError(err.message || 'Tracking record not found.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const hashToken = location.hash ? location.hash.slice(1).trim() : '';
    if (hashToken) {
      setTokenInput(hashToken);
      runLookup(hashToken);
    }
  }, [location.hash, runLookup]);

  function handleSubmit(event) {
    event.preventDefault();
    runLookup(tokenInput);
  }

  const stage = record ? getProgressStage(record.status) : 0;
  const stageLabels = ['SUBMITTED', 'COLLECTED', 'AT FACILITY', 'OUTCOME'];

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid border-x border-[#2A2A2A] lg:grid-cols-12">
          {/* LEFT PANEL: Heading, Token Lookup, QR Scanner & Close-up PCB Photo */}
          <section className="border-b border-[#2A2A2A] p-6 sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
            <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
              TRACK REQUEST // ZERO-PII VIEW
            </p>
            <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase">
              TRACK YOUR
              <br />
              E-WASTE <span className="text-[#D4FF00]">/</span>
            </h1>
            <p className="mt-4 text-sm leading-6 text-[#888888]">
              Enter your private tracking token from <code className="text-[#F5F5EB]">/track#&lt;token&gt;</code>{' '}
              or scan your QR label to inspect custody status.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-3" noValidate>
              <label htmlFor="tracking-token-input" className="sr-only">
                Private tracking token
              </label>
              <div className="flex">
                <input
                  id="tracking-token-input"
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Paste private tracking token..."
                  aria-invalid={Boolean(error)}
                  className="w-full border border-[#444444] bg-[#1A1A1A] px-3.5 py-3 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Track Request"
                  className="inline-flex shrink-0 items-center gap-2 bg-[#D4FF00] px-5 py-3 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase transition-colors hover:bg-[#B8DF00] disabled:opacity-60"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? '...' : 'TRACK'}</span>
                </button>
              </div>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-4 border border-rose-500/70 bg-[#1A1A1A] p-3 font-mono text-xs leading-5 text-rose-300"
              >
                {error}
              </div>
            )}

            <div className="mt-6 border-t border-[#2A2A2A] pt-6">
              <p className="mb-3 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#888888] uppercase">
                OR SCAN QR LABEL
              </p>
              <QrScanner
                onTokenDetected={(detected) => {
                  setTokenInput(detected);
                  runLookup(detected);
                }}
              />
            </div>

            <div className="mt-8 hidden overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A] lg:block">
              <img
                src={pcbCloseupImg}
                alt="Close-up of dismantled electronic circuit board"
                className="h-44 w-full object-cover opacity-80"
              />
            </div>
          </section>

          {/* RIGHT PANEL: Privacy-Safe Tracking Result & Custody Timeline */}
          <section className="p-6 sm:p-10 lg:col-span-7">
            {!record ? (
              <div className="flex h-full min-h-[340px] flex-col justify-between border border-[#2A2A2A] bg-[#1A1A1A] p-8">
                <div>
                  <p className="font-mono text-xs tracking-[0.2em] text-[#D4FF00] uppercase">
                    AWAITING TRACKING CREDENTIAL
                  </p>
                  <h2 className="mt-3 font-display text-4xl tracking-wide text-[#F5F5EB] uppercase">
                    PRIVACY-SAFE CUSTODY LEDGER
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-[#888888]">
                    Public tracking displays item metadata, hub assignment, verification level, and
                    append-only custody events. Personal names, phone numbers, emails, pickup
                    localities, and internal notes are never exposed here.
                  </p>
                </div>

                <div className="mt-8 flex items-center gap-2 font-mono text-[11px] text-[#888888] uppercase">
                  <ShieldCheck className="h-4 w-4 text-[#D4FF00]" aria-hidden="true" />
                  <span>192-BIT SHA-256 HASHED TOKEN VERIFICATION</span>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header + Status */}
                <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-mono text-2xl font-bold text-[#F5F5EB]">
                        {record.referenceCode}
                      </h2>
                      {record.isDemo && <DemoBadge label="DEMO" />}
                    </div>
                    <StatusBadge status={record.status} />
                  </div>

                  {/* 4-Stage Progress Bar */}
                  {stage > 0 ? (
                    <div className="mt-6 border-t border-[#2A2A2A] pt-6">
                      <div className="relative flex items-center justify-between">
                        <div
                          className="absolute left-4 right-4 top-2.5 h-[1px] bg-[#444444]"
                          aria-hidden="true"
                        />
                        {stageLabels.map((lbl, idx) => {
                          const stepNum = idx + 1;
                          const reached = stage >= stepNum;
                          return (
                            <div key={lbl} className="relative z-10 flex flex-col items-center">
                              <span
                                className={`h-5 w-5 rounded-full border-2 bg-[#080808] ${
                                  reached ? 'border-[#D4FF00] bg-[#D4FF00]/20' : 'border-[#444444]'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`mt-2 font-mono text-[10px] tracking-wider uppercase ${
                                  reached ? 'text-[#D4FF00]' : 'text-[#888888]'
                                }`}
                              >
                                {lbl}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-[#2A2A2A] pt-4 font-mono text-xs text-amber-300 uppercase">
                      Request closed ({record.status})
                      {record.publicCloseReason ? ` — ${record.publicCloseReason}` : ''}
                    </p>
                  )}

                  {/* Privacy-Safe Metadata */}
                  <dl className="mt-6 grid gap-4 border-t border-[#2A2A2A] pt-5 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Item</dt>
                      <dd className="mt-1 font-semibold text-[#F5F5EB]">
                        {record.itemType?.name || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Quantity &amp; Condition</dt>
                      <dd className="mt-1 text-[#F5F5EB]">
                        {record.quantity} × ({record.condition})
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Hazard Class</dt>
                      <dd className="mt-1">
                        <HazardBadge level={record.itemType?.hazardLevel || 'LOW'} />
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Intake Method</dt>
                      <dd className="mt-1 font-mono text-[#F5F5EB]">
                        {record.intakeMethod === 'DROP_OFF' ? 'DROP-OFF' : 'PICKUP'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-mono text-[#888888] uppercase">Hub / Location</dt>
                      <dd className="mt-1 text-[#F5F5EB]">
                        {record.hub?.name || 'Coordinated Pickup (Location private)'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Custody Timeline */}
                <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-6">
                  <div className="mb-5 flex items-center justify-between border-b border-[#2A2A2A] pb-3">
                    <h3 className="font-display text-2xl tracking-wide text-[#F5F5EB] uppercase">
                      CUSTODY TIMELINE
                    </h3>
                    <span className="font-mono text-[11px] text-[#888888] uppercase">
                      {record.custodyEvents?.length || 0} EVENTS
                    </span>
                  </div>
                  <CustodyTimeline events={record.custodyEvents || []} />
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
