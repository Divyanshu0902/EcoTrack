import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2, Check, MapPin, Package, Search, ShieldAlert, ShieldCheck, Truck, X } from 'lucide-react';
import { lookupTracking } from '../services/publicApi.js';
import { CustodyTimeline } from '../components/CustodyTimeline.jsx';
import { QrScanner } from '../components/QrScanner.jsx';
import { CategoryImage } from '../components/CategoryImage.jsx';
import { CONDITION_OPTIONS } from '../utils/statusMeta.js';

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
  const [record, setRecord] = useState(null);

  const runLookup = useCallback(async (rawToken) => {
    const token = String(rawToken || '').trim();

    if (!token) {
      window.alert('Paste your private tracking token or scan your QR label.');
      return;
    }

    if (ECO_REFERENCE_PATTERN.test(token)) {
      setRecord(null);
      window.alert(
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
      window.alert(err.message || 'Tracking record not found.');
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
          <section className="border-b border-[#1F1F1F] p-6 sm:p-10 lg:sticky lg:top-16 lg:col-span-5 lg:self-start lg:border-b-0">
            <h1 className="font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase">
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
              <div className="flex overflow-hidden rounded-full border-2 border-[#242424] bg-[#0D0D0D] transition-colors focus-within:border-[#D4FF00]">
                <div className="relative flex-1">
                  <input
                    id="tracking-token-input"
                    type="text"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Private tracking token..."
                    className="w-full bg-transparent py-3.5 pl-5 pr-9 font-mono text-xs text-[#F5F5EB] placeholder-[#666666] focus:outline-none"
                  />
                  {tokenInput && (
                    <button
                      type="button"
                      onClick={() => setTokenInput('')}
                      aria-label="Clear tracking token"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#666666] transition-colors hover:text-[#F5F5EB]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Track Request"
                  className="inline-flex shrink-0 items-center gap-2 bg-[#D4FF00] px-5 py-3.5 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase transition-colors hover:bg-[#B8DF00] disabled:opacity-60"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>{loading ? '...' : 'TRACK'}</span>
                </button>
              </div>
            </form>

            <div className="mt-8 border-t border-[#1F1F1F] pt-6">
              <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                QR SCAN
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
          <section className="border-[#1F1F1F] p-6 sm:p-10 lg:col-span-7 lg:border-l">
            {!record ? (
              <div className="flex h-full min-h-[300px] flex-col justify-between border border-[#242424] bg-[#0D0D0D] p-8">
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
                <div className="border border-[#242424] bg-[#0D0D0D] p-6 sm:p-8">
                  <div className="flex items-center gap-4">
                    {record.itemType?.slug && (
                      <div className="hidden w-20 shrink-0 border border-[#1F1F1F] sm:block">
                        <CategoryImage
                          slug={record.itemType.slug}
                          name={record.itemType.name}
                          variant="line"
                        />
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-4xl leading-none tracking-wide text-[#F5F5EB] uppercase sm:text-5xl">
                        {record.referenceCode}
                      </h2>
                      {record.itemType?.name && (
                        <p className="mt-1.5 font-mono text-xs text-[#888888]">
                          {record.itemType.name} · {record.quantity} unit
                          {Number(record.quantity) === 1 ? '' : 's'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 4-Stage Progress Bar */}
                  {stage > 0 ? (
                    <div className="mt-6 border-t border-[#1F1F1F] pt-6">
                      <div className="relative grid grid-cols-4">
                        <div
                          className="absolute left-[12.5%] right-[12.5%] top-2 h-[1px] bg-[#262626]"
                          aria-hidden="true"
                        />
                        <div
                          className="absolute left-[12.5%] top-2 h-[1px] bg-[#D4FF00] transition-all duration-300"
                          style={{
                            width: `${((stage - 1) / (stageLabels.length - 1)) * 75}%`,
                          }}
                          aria-hidden="true"
                        />
                        {stageLabels.map((lbl, idx) => {
                          const stepNum = idx + 1;
                          const completed = stage > stepNum;
                          const active = stage === stepNum;
                          const reached = stage >= stepNum;
                          return (
                            <div key={lbl} className="relative z-10 flex flex-col items-center">
                              <span
                                key={active ? `${record.referenceCode}-active-dot` : lbl}
                                className={`relative flex h-4 w-4 items-center justify-center rounded-full border-2 ${reached
                                  ? 'border-[#D4FF00] bg-[#D4FF00]'
                                  : 'border-[#444444] bg-[#0D0D0D]'
                                  } ${active ? 'animate-check-circle-once' : ''}`}
                                aria-hidden="true"
                              >
                                {reached && (
                                  <svg
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    className="h-3 w-3 text-[#080808]"
                                  >
                                    <path
                                      d="M4.5 10.5l3.5 3.5 7.5-7.5"
                                      pathLength="1"
                                      stroke="currentColor"
                                      strokeWidth="2.75"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      className={active ? 'animate-check-stroke-once' : ''}
                                    />
                                  </svg>
                                )}
                              </span>
                              <span
                                className={`mt-2.5 text-center font-mono text-[10px] tracking-wider uppercase ${reached ? 'text-[#D4FF00]' : 'text-[#888888]'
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
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                        <Package className="h-3.5 w-3.5 text-[#666666]" strokeWidth={1.5} aria-hidden="true" />
                        <span>Condition</span>
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-[#F5F5EB]">
                        {CONDITION_OPTIONS.find((c) => c.value === record.condition)?.label ||
                          record.condition}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                        <ShieldAlert className="h-3.5 w-3.5 text-[#666666]" strokeWidth={1.5} aria-hidden="true" />
                        <span>Hazard Class</span>
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-[#F5F5EB]">
                        {record.itemType?.hazardLevel === 'HIGH'
                          ? 'High Hazard'
                          : record.itemType?.hazardLevel === 'MEDIUM'
                            ? 'Medium Hazard'
                            : 'Low Hazard'}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                        {record.intakeMethod === 'DROP_OFF' ? (
                          <MapPin className="h-3.5 w-3.5 text-[#666666]" strokeWidth={1.5} aria-hidden="true" />
                        ) : (
                          <Truck className="h-3.5 w-3.5 text-[#666666]" strokeWidth={1.5} aria-hidden="true" />
                        )}
                        <span>Intake Method</span>
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-[#F5F5EB]">
                        {record.intakeMethod === 'DROP_OFF' ? 'Drop-Off' : 'Pickup'}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                        <Building2 className="h-3.5 w-3.5 text-[#666666]" strokeWidth={1.5} aria-hidden="true" />
                        <span>Hub / Location</span>
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium text-[#F5F5EB]">
                        {record.hub?.name || 'Coordinated Pickup'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Custody Timeline */}
                <div className="border border-[#242424] bg-[#0D0D0D] p-6 sm:p-8">
                  <div className="mb-6 flex items-center justify-between border-b border-[#1F1F1F] pb-3">
                    <h3 className="font-display text-2xl tracking-wide text-[#F5F5EB] uppercase">
                      CUSTODY TIMELINE
                    </h3>
                    <span className="font-mono text-[11px] text-[#888888] uppercase">
                      {record.custodyEvents?.length || 0} EVENT
                      {(record.custodyEvents?.length || 0) === 1 ? '' : 'S'}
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
