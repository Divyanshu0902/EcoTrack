import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, ShieldCheck } from 'lucide-react';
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
  return 1;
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
      setError('Paste your private tracking token or scan your QR label.');
      return;
    }

    if (ECO_REFERENCE_PATTERN.test(token)) {
      setRecord(null);
      setError(
        'Short reference codes (ECO-...) cannot unlock tracking records for privacy protection. Use your private tracking link or QR label.'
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
        <div className="grid border-x border-[#1F1F1F] lg:grid-cols-12">
          {/* LEFT PANEL */}
          <section className="border-b border-[#1F1F1F] p-6 sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
            <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
              CUSTODY TRACKER
            </p>
            <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase">
              TRACK YOUR
              <br />
              E-WASTE <span className="text-[#D4FF00]">/</span>
            </h1>
            <p className="mt-4 text-sm leading-6 text-[#888888]">
              Paste your private tracking token or scan your QR label.
            </p>

            <form onSubmit={handleSubmit} className="mt-6" noValidate>
              <label htmlFor="tracking-token-input" className="sr-only">
                Private tracking token
              </label>
              <div className="flex">
                <input
                  id="tracking-token-input"
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Private tracking token..."
                  aria-invalid={Boolean(error)}
                  className="w-full border border-[#2C2C2C] bg-[#111111] px-3.5 py-3 font-mono text-xs text-[#F5F5EB] placeholder-[#666666] focus:border-[#D4FF00] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Track Request"
                  className="inline-flex shrink-0 items-center gap-2 bg-[#D4FF00] px-5 py-3 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase hover:bg-[#B8DF00] disabled:opacity-60"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? '...' : 'TRACK'}</span>
                </button>
              </div>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-4 border-l-2 border-rose-500 bg-[#141414] p-3 font-mono text-xs leading-5 text-rose-300"
              >
                {error}
              </div>
            )}

            <div className="mt-8 border-t border-[#1F1F1F] pt-6">
              <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                QR LABEL SCAN
              </p>
              <QrScanner
                onTokenDetected={(detected) => {
                  setTokenInput(detected);
                  runLookup(detected);
                }}
              />
            </div>
          </section>

          {/* RIGHT PANEL */}
          <section className="p-6 sm:p-10 lg:col-span-7">
            {!record ? (
              <div className="flex h-full min-h-[300px] flex-col justify-between bg-[#111111] p-8 ring-1 ring-[#222222]">
                <div>
                  <p className="font-mono text-xs tracking-[0.2em] text-[#D4FF00] uppercase">
                    READY FOR LOOKUP
                  </p>
                  <h2 className="mt-3 font-display text-4xl tracking-wide text-[#F5F5EB] uppercase">
                    PRIVACY-SAFE CUSTODY VIEW
                  </h2>
                  <p className="mt-3 max-w-md text-sm leading-6 text-[#888888]">
                    Displays item status, stage progress, and custody timestamps without exposing
                    personal contact details.
                  </p>
                </div>

                <div className="mt-8 flex items-center gap-2 font-mono text-[11px] text-[#888888] uppercase">
                  <ShieldCheck className="h-4 w-4 text-[#D4FF00]" aria-hidden="true" />
                  <span>SHA-256 HASHED TOKEN VERIFICATION</span>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="bg-[#111111] p-6 ring-1 ring-[#222222] sm:p-8">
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
                    <div className="mt-6 border-t border-[#1F1F1F] pt-6">
                      <div className="relative flex items-center justify-between">
                        <div
                          className="absolute left-4 right-4 top-2 h-[1px] bg-[#333333]"
                          aria-hidden="true"
                        />
                        {stageLabels.map((lbl, idx) => {
                          const reached = stage >= idx + 1;
                          return (
                            <div key={lbl} className="relative z-10 flex flex-col items-center">
                              <span
                                className={`h-4 w-4 rounded-full border-2 bg-[#080808] ${
                                  reached ? 'border-[#D4FF00] bg-[#D4FF00]' : 'border-[#444444]'
                                }`}
                                aria-hidden="true"
                              />
                              <span
                                className={`mt-2.5 font-mono text-[10px] tracking-wider uppercase ${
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
                    <p className="mt-4 border-t border-[#1F1F1F] pt-4 font-mono text-xs text-amber-300 uppercase">
                      Request closed ({record.status})
                      {record.publicCloseReason ? ` — ${record.publicCloseReason}` : ''}
                    </p>
                  )}

                  {/* Essential Metadata */}
                  <dl className="mt-6 grid gap-5 border-t border-[#1F1F1F] pt-5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Item &amp; Quantity</dt>
                      <dd className="mt-1 text-sm font-medium text-[#F5F5EB]">
                        {record.itemType?.name || '—'} · {record.quantity} × ({record.condition})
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
                    <div>
                      <dt className="font-mono text-[#888888] uppercase">Hub / Location</dt>
                      <dd className="mt-1 text-[#F5F5EB]">
                        {record.hub?.name || 'Coordinated Pickup'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Custody Timeline */}
                <div className="bg-[#111111] p-6 ring-1 ring-[#222222] sm:p-8">
                  <div className="mb-6 flex items-center justify-between border-b border-[#1F1F1F] pb-3">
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
