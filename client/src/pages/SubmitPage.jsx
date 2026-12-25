import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Lock,
  Mail,
  MapPin,
  Phone,
  Printer,
  ShieldAlert,
  Truck,
  User,
} from 'lucide-react';
import {
  fetchHubs,
  fetchItemTypes,
  fetchTrackingQrBlob,
  submitEWasteRequest,
} from '../services/publicApi.js';
import { CategoryImage } from '../components/CategoryImage.jsx';
import { ConditionGlyph } from '../components/ConditionGlyph.jsx';
import { DemoBadge } from '../components/Badges.jsx';
import { CONDITION_OPTIONS, SOURCE_OPTIONS } from '../utils/statusMeta.js';

const STEPS = [
  { num: 1, title: 'CATEGORY' },
  { num: 2, title: 'ITEM DETAILS' },
  { num: 3, title: 'HANDOVER' },
  { num: 4, title: 'CONFIRM' },
];

const HAZARD_DOT = {
  HIGH: 'bg-rose-400 text-rose-300',
  MEDIUM: 'bg-amber-300 text-amber-200',
  LOW: 'bg-[#888888] text-[#888888]',
};

export function SubmitPage() {
  const [searchParams] = useSearchParams();
  const initialItemId = searchParams.get('itemTypeId') || '';
  const initialHubId = searchParams.get('hubId') || '';

  const [step, setStep] = useState(1);
  const [itemTypes, setItemTypes] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [form, setForm] = useState({
    itemTypeId: initialItemId,
    customLabel: '',
    condition: 'WORKING',
    quantity: '1',
    sourceType: 'INDIVIDUAL',
    intakeMethod: 'DROP_OFF',
    hubId: initialHubId,
    hazardAcknowledged: false,
    submitterName: '',
    submitterEmail: '',
    contactPhone: '',
    pickupArea: '',
    submitterNotes: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [created, setCreated] = useState(null);
  const [qrObjectUrl, setQrObjectUrl] = useState('');
  const [qrLoading, setQrLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchItemTypes(), fetchHubs()])
      .then(([types, hubList]) => {
        if (!active) return;
        setItemTypes(types);
        setHubs(hubList);
        setForm((prev) => ({
          ...prev,
          itemTypeId: prev.itemTypeId || String(types[0]?.id || ''),
          hubId: prev.hubId || String(hubList[0]?.id || ''),
          intakeMethod: hubList.length === 0 && !initialHubId ? 'PICKUP' : prev.intakeMethod,
        }));
      })
      .catch((err) => {
        if (active) setCatalogError(err.message);
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialHubId]);

  useEffect(() => {
    return () => {
      if (qrObjectUrl) URL.revokeObjectURL(qrObjectUrl);
    };
  }, [qrObjectUrl]);

  const selectedItem = useMemo(
    () => itemTypes.find((t) => String(t.id) === String(form.itemTypeId)) || null,
    [itemTypes, form.itemTypeId]
  );

  const selectedHub = useMemo(
    () => hubs.find((h) => String(h.id) === String(form.hubId)) || null,
    [hubs, form.hubId]
  );

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name] || name === 'intakeMethod') {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        if (name === 'intakeMethod') {
          delete next.hubId;
          delete next.contactPhone;
          delete next.pickupArea;
          delete next.submitterEmail;
        }
        return next;
      });
    }
  }

  function validateStep1() {
    const errs = {};
    if (!form.itemTypeId) errs.itemTypeId = 'Please choose an item category.';
    return errs;
  }

  function validateStep2() {
    const errs = {};
    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000) {
      errs.quantity = 'Quantity must be a whole number between 1 and 10,000.';
    }
    return errs;
  }

  function validateStep3() {
    const errs = {};
    if (!form.submitterName.trim()) {
      errs.submitterName = 'Please enter your name or organization contact.';
    }
    if (form.intakeMethod === 'DROP_OFF' && !form.hubId) {
      errs.hubId = 'Please select a drop-off hub.';
    }
    if (form.intakeMethod === 'PICKUP') {
      if (!form.submitterEmail.trim() && !form.contactPhone.trim()) {
        errs.contactPhone = 'Pickup requests require either an email address or a contact phone.';
      }
      if (!form.pickupArea.trim()) {
        errs.pickupArea = 'Pickup requests require a general locality or pickup area.';
      }
    }
    return errs;
  }

  function validateAll() {
    const errs = { ...validateStep1(), ...validateStep2(), ...validateStep3() };
    if (selectedItem?.hazardLevel === 'HIGH' && !form.hazardAcknowledged) {
      errs.hazardAcknowledged = 'Please acknowledge the high-hazard safety notice before submitting.';
    }
    return errs;
  }

  function handleNextStep(targetStep) {
    setSubmitError('');
    if (targetStep === 2) {
      const errs = validateStep1();
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        setSubmitError('Please select a category before continuing.');
        return;
      }
      setFieldErrors({});
      setStep(2);
      return;
    }

    if (targetStep === 3) {
      const errs = { ...validateStep1(), ...validateStep2() };
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        setSubmitError('Please fix the highlighted item details before continuing.');
        return;
      }
      setFieldErrors({});
      setStep(3);
      return;
    }

    if (targetStep === 4) {
      const errs = { ...validateStep1(), ...validateStep2(), ...validateStep3() };
      if (Object.keys(errs).length > 0) {
        setFieldErrors(errs);
        setSubmitError('Please fix the highlighted handover fields before continuing.');
        return;
      }
      setFieldErrors({});
      setStep(4);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');

    const clientErrs = validateAll();
    if (Object.keys(clientErrs).length > 0) {
      setFieldErrors(clientErrs);
      setSubmitError('Please fix the highlighted fields below.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        itemTypeId: Number(form.itemTypeId),
        customLabel: form.customLabel.trim() || undefined,
        condition: form.condition,
        quantity: Number(form.quantity),
        sourceType: form.sourceType,
        intakeMethod: form.intakeMethod,
        hubId: form.intakeMethod === 'DROP_OFF' ? Number(form.hubId) : null,
        hazardAcknowledged: Boolean(form.hazardAcknowledged),
        submitterName: form.submitterName.trim(),
        submitterEmail: form.submitterEmail.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        pickupArea: form.intakeMethod === 'PICKUP' ? form.pickupArea.trim() : undefined,
        submitterNotes: form.submitterNotes.trim() || undefined,
      };

      const result = await submitEWasteRequest(payload);
      setCreated(result);
      setQrLoading(true);

      try {
        const blob = await fetchTrackingQrBlob(result.trackingToken);
        setQrObjectUrl(URL.createObjectURL(blob));
      } catch {
        // Confirmation still succeeds even if QR image fails.
      } finally {
        setQrLoading(false);
      }
    } catch (err) {
      if (Array.isArray(err.details)) {
        const nextErrs = {};
        for (const item of err.details) {
          if (item.field) nextErrs[item.field] = item.message;
        }
        setFieldErrors(nextErrs);
      }
      setSubmitError(err.message || 'Could not submit request. Please check your entries.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    if (qrObjectUrl) URL.revokeObjectURL(qrObjectUrl);
    setQrObjectUrl('');
    setCreated(null);
    setStep(1);
    setCopied(false);
    setFieldErrors({});
    setSubmitError('');
    setForm((prev) => ({
      ...prev,
      customLabel: '',
      quantity: '1',
      hazardAcknowledged: false,
      submitterNotes: '',
    }));
  }

  async function handleCopyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: user can copy manually from readonly input.
    }
  }

  if (created) {
    const trackingPath = created.trackingPath || `/track#${created.trackingToken}`;
    const fullTrackingUrl = created.trackingUrl || `${window.location.origin}${trackingPath}`;

    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="border border-[#242424] bg-[#0D0D0D]">
          {/* TOP BAR: Confirmation Status & Print */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1F1F1F] px-6 py-4 sm:px-10">
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-2.5 font-mono text-xs font-semibold tracking-[0.18em] text-[#D4FF00] uppercase sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={1.75} aria-hidden="true" />
                <span>Intake Confirmed</span>
              </p>
              {created.isDemo && <DemoBadge label="DEMO" />}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-2 border border-[#333333] px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase transition-colors hover:border-[#D4FF00] hover:text-[#D4FF00]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>

          <div className="grid md:grid-cols-12">
            {/* LEFT ZONE: Reference, Private Link & Actions */}
            <div className="flex flex-col justify-between space-y-8 p-6 sm:p-10 md:col-span-7">
              <div className="space-y-8">
                <div>
                  <h1 className="font-display text-5xl leading-none tracking-wide text-[#F5F5EB] uppercase sm:text-6xl">
                    {created.referenceCode}
                  </h1>
                  {selectedItem && (
                    <p className="mt-2 font-mono text-xs text-[#888888]">
                      {selectedItem.name} · {form.quantity} unit
                      {Number(form.quantity) === 1 ? '' : 's'} ·{' '}
                      {form.intakeMethod === 'DROP_OFF' ? 'Drop-Off' : 'Pickup'}
                    </p>
                  )}
                </div>

              <div className="space-y-5 border-t border-[#1F1F1F] pt-6">
                <p className="flex items-start gap-2.5 text-xs leading-5 text-[#888888]">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5F5EB]" strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    <span className="text-[#F5F5EB]">Save this private link.</span> EcoTrack stores
                    only a SHA-256 hash of your token and cannot recover it later.
                  </span>
                </p>

                <div>
                  <label
                    htmlFor="tracking-link-output"
                    className="block font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase"
                  >
                    Private Tracking URL
                  </label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <input
                      id="tracking-link-output"
                      type="text"
                      readOnly
                      value={fullTrackingUrl}
                      className="min-w-0 flex-1 truncate border-b border-[#2A2A2A] bg-transparent py-2 font-mono text-[11px] text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(fullTrackingUrl)}
                      className="inline-flex shrink-0 items-center gap-1.5 border border-[#333333] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#F5F5EB] uppercase transition-colors hover:border-[#D4FF00] hover:text-[#D4FF00]"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-[#D4FF00]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center gap-3 border-t border-[#1F1F1F] pt-6">
              <Link
                to={trackingPath}
                className="inline-flex items-center gap-2 bg-[#D4FF00] px-5 py-3 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
              >
                <span>Open Tracker</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-3 py-3 font-mono text-xs tracking-wider text-[#888888] uppercase hover:text-[#F5F5EB]"
              >
                New Request
              </button>
            </div>
          </div>

          {/* RIGHT ZONE: Custody QR Label Panel */}
          <div className="flex flex-col items-center justify-center border-t border-[#1F1F1F] bg-[#090909] p-8 text-center sm:p-10 md:col-span-5 md:border-l md:border-t-0">
            <p className="mb-5 font-mono text-[10px] tracking-[0.2em] text-[#777777] uppercase">
              Custody QR Label
            </p>
            {qrLoading ? (
              <p className="font-mono text-xs uppercase tracking-wider text-[#888888]">
                Generating QR label&hellip;
              </p>
            ) : qrObjectUrl ? (
              <>
                <div className="bg-[#F5F5EB] p-3">
                  <img
                    src={qrObjectUrl}
                    alt={`QR label for ${created.referenceCode}`}
                    className="h-44 w-44 grayscale contrast-200"
                  />
                </div>
                <a
                  href={qrObjectUrl}
                  download={`ecotrack-${created.referenceCode}.png`}
                  className="no-print mt-6 inline-flex items-center gap-2 border border-[#333333] px-4 py-2.5 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase transition-colors hover:border-[#D4FF00] hover:text-[#D4FF00]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download QR PNG</span>
                </a>
              </>
            ) : (
              <p className="font-mono text-xs text-[#888888]">
                QR preview unavailable — your tracking link is active.
              </p>
            )}
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid border-x border-[#1F1F1F] lg:grid-cols-12">
          {/* LEFT PANEL: Sticky Editorial Heading + 4-Step Progress */}
          <aside className="border-b border-[#1F1F1F] p-6 sm:p-10 lg:sticky lg:top-16 lg:col-span-4 lg:self-start lg:border-b-0">
            <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
              INTAKE WORKFLOW
            </p>
            <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase">
              SUBMIT
              <br />
              A REQUEST <span className="text-[#D4FF00]">/</span>
            </h1>
            <p className="mt-4 max-w-xs text-sm leading-6 text-[#888888]">
              Select one category per request to receive a private tracking link and QR label.
            </p>

            <ol className="mt-12 space-y-6" aria-label="Submission steps">
              {STEPS.map((s) => {
                const isActive = step === s.num;
                const isDone = step > s.num;
                return (
                  <li key={s.num}>
                    <button
                      type="button"
                      onClick={() => {
                        if (s.num < step) setStep(s.num);
                        else if (s.num > step) handleNextStep(s.num);
                      }}
                      className="flex w-full items-center gap-4 text-left"
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border font-mono text-xs font-bold transition-colors ${
                          isActive
                            ? 'border-[#D4FF00] bg-[#D4FF00] text-[#080808]'
                            : isDone
                              ? 'border-[#D4FF00] bg-[#141414] text-[#D4FF00]'
                              : 'border-[#333333] bg-[#080808] text-[#888888]'
                        }`}
                      >
                        {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : s.num}
                      </span>
                      <span
                        className={`font-mono text-xs tracking-[0.16em] uppercase ${
                          isActive ? 'font-bold text-[#F5F5EB]' : 'text-[#888888]'
                        }`}
                      >
                        {s.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>

          {/* RIGHT PANEL: Multi-Step Interactive Form */}
          <section className="p-6 sm:p-10 lg:col-span-8 lg:border-l lg:border-[#1F1F1F]">
            {catalogLoading && (
              <p className="font-mono text-xs uppercase tracking-wider text-[#888888]">
                Loading item categories&hellip;
              </p>
            )}
            {catalogError && (
              <div
                role="alert"
                className="border-l-2 border-rose-500 bg-[#141414] p-4 font-mono text-xs text-rose-300"
              >
                Could not load intake catalog: {catalogError}
              </div>
            )}

            {!catalogLoading && !catalogError && (
              <form onSubmit={handleSubmit} className="space-y-8" noValidate>
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 border-l-2 border-rose-500 bg-[#141414] p-4 font-mono text-xs text-rose-300"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* STEP 1: IMAGE-LED CATEGORY SELECTION */}
                {step === 1 && (
                  <div className="space-y-8">
                    <fieldset>
                      <legend className="font-mono text-xs font-semibold tracking-[0.18em] text-[#888888] uppercase">
                        01 // CHOOSE CATEGORY *
                      </legend>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {itemTypes.map((type) => {
                          const selected = String(form.itemTypeId) === String(type.id);
                          const hazardStyle = HAZARD_DOT[type.hazardLevel] || HAZARD_DOT.LOW;
                          const dotColor = hazardStyle.split(' ')[0];
                          const textColor = hazardStyle.split(' ')[1];

                          return (
                            <label
                              key={type.id}
                              className={`group relative flex cursor-pointer flex-col overflow-hidden transition-all ${
                                selected
                                  ? 'bg-[#121212] ring-1 ring-[#D4FF00]'
                                  : 'bg-[#0A0A0A] ring-1 ring-[#1F1F1F] hover:ring-[#3A3A3A]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="itemTypeId"
                                value={String(type.id)}
                                checked={selected}
                                onChange={(e) => updateField('itemTypeId', e.target.value)}
                                className="sr-only"
                              />
                              <div className="relative">
                                <CategoryImage slug={type.slug} name={type.name} variant="line" />
                                {selected && (
                                  <span
                                    className="absolute right-2.5 top-2.5 grid h-5 w-5 place-items-center bg-[#D4FF00] text-[#080808]"
                                    aria-hidden="true"
                                  >
                                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-1 flex-col justify-between p-4">
                                <div>
                                  <h2 className="font-sans text-sm font-semibold leading-snug text-[#F5F5EB]">
                                    {type.name}
                                  </h2>
                                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#888888]">
                                    {type.shortDescription}
                                  </p>
                                </div>

                                <div className="mt-3 flex items-center gap-1.5 pt-2 font-mono text-[10px] tracking-wider uppercase">
                                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
                                  <span className={textColor}>{type.hazardLevel} HAZARD</span>
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                      {fieldErrors.itemTypeId && (
                        <p className="mt-2 font-mono text-xs text-rose-400">
                          {fieldErrors.itemTypeId}
                        </p>
                      )}
                    </fieldset>

                    {(selectedItem?.hazardWarning || selectedItem?.safetyWarning) && (
                      <div className="flex items-start gap-3 border-l-2 border-rose-500/80 bg-[#141414] px-4 py-3 text-xs leading-5 text-rose-200">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                        <span>
                          <strong className="font-mono uppercase text-rose-300">{selectedItem.name}:</strong>{' '}
                          {selectedItem.hazardWarning || selectedItem.safetyWarning}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        onClick={() => handleNextStep(2)}
                        className="inline-flex items-center gap-2 bg-[#D4FF00] px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                      >
                        <span>NEXT</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: CONDITION, QUANTITY, SOURCE, MODEL */}
                {step === 2 && (
                  <div className="space-y-8">
                    {selectedItem && (
                      <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-4">
                        <div>
                          <p className="font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                            Selected Category
                          </p>
                          <p className="mt-1 font-sans text-base font-semibold text-[#F5F5EB]">
                            {selectedItem.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="font-mono text-[11px] tracking-wider text-[#D4FF00] uppercase hover:underline"
                        >
                          Change
                        </button>
                      </div>
                    )}

                    <fieldset className="pt-1">
                      <legend className="font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                        Condition
                      </legend>
                      <div className="mt-3 grid grid-cols-2 divide-y divide-[#1F1F1F] border-y border-[#1F1F1F] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                        {CONDITION_OPTIONS.map((opt) => {
                          const selected = form.condition === opt.value;
                          return (
                            <label
                              key={opt.value}
                              className={`group flex cursor-pointer flex-col items-center gap-2.5 px-3 py-5 text-center transition-colors ${
                                selected
                                  ? 'bg-[#121212] text-[#D4FF00]'
                                  : 'bg-transparent text-[#777777] hover:bg-[#0E0E0E] hover:text-[#F5F5EB]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="condition"
                                value={opt.value}
                                checked={selected}
                                onChange={(e) => updateField('condition', e.target.value)}
                                className="sr-only"
                              />
                              <ConditionGlyph value={opt.value} selected={selected} />
                              <span className="font-mono text-[11px] tracking-wider uppercase">
                                {opt.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="grid gap-8 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="quantity"
                          className="block font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          Quantity
                        </label>
                        <input
                          id="quantity"
                          name="quantity"
                          type="number"
                          min={1}
                          max={10000}
                          required
                          value={form.quantity}
                          onChange={(e) => updateField('quantity', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.quantity)}
                          aria-describedby={fieldErrors.quantity ? 'quantity-err' : undefined}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 font-mono text-sm text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
                        />
                        {fieldErrors.quantity && (
                          <p id="quantity-err" className="mt-1.5 font-mono text-xs text-rose-400">
                            {fieldErrors.quantity}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="sourceType"
                          className="block font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          Source
                        </label>
                        <select
                          id="sourceType"
                          name="sourceType"
                          value={form.sourceType}
                          onChange={(e) => updateField('sourceType', e.target.value)}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-[#080808] py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
                        >
                          {SOURCE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="customLabel"
                          className="block font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          Model / Note (Optional)
                        </label>
                        <input
                          id="customLabel"
                          name="customLabel"
                          type="text"
                          maxLength={120}
                          value={form.customLabel}
                          onChange={(e) => updateField('customLabel', e.target.value)}
                          placeholder="e.g., Dell Latitude 5420"
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-2 border border-[#333333] px-5 py-3 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase hover:border-[#D4FF00]"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>BACK</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNextStep(3)}
                        className="inline-flex items-center gap-2 bg-[#D4FF00] px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                      >
                        <span>CONTINUE TO HANDOVER</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: HANDOVER & CONTACT */}
                {step === 3 && (
                  <div className="space-y-8">
                    <fieldset>
                      <legend className="font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                        Intake Method
                      </legend>
                      <div className="mt-3 grid grid-cols-2 divide-x divide-[#1F1F1F] border-y border-[#1F1F1F]">
                        {[
                          {
                            value: 'DROP_OFF',
                            title: 'Drop-Off',
                            desc: hubs.length > 0 ? 'Hand off at a listed hub' : 'No hubs listed yet',
                            Icon: Building2,
                          },
                          {
                            value: 'PICKUP',
                            title: 'Pickup',
                            desc: 'Coordinate collection',
                            Icon: Truck,
                          },
                        ].map((opt) => {
                          const selected = form.intakeMethod === opt.value;
                          const Icon = opt.Icon;
                          return (
                            <label
                              key={opt.value}
                              className={`flex cursor-pointer items-start gap-3 px-4 py-4 transition-colors ${
                                selected
                                  ? 'bg-[#121212] text-[#D4FF00]'
                                  : 'bg-transparent text-[#888888] hover:bg-[#0E0E0E] hover:text-[#F5F5EB]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="intakeMethod"
                                value={opt.value}
                                checked={selected}
                                onChange={(e) => updateField('intakeMethod', e.target.value)}
                                className="sr-only"
                              />
                              <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                              <div>
                                <span className="block font-mono text-xs font-semibold tracking-wider uppercase">
                                  {opt.title}
                                </span>
                                <span className="mt-1 block text-xs text-[#777777]">{opt.desc}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    {form.intakeMethod === 'DROP_OFF' ? (
                      <div>
                        <label
                          htmlFor="hubId"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Drop-Off Hub</span>
                        </label>
                        <select
                          id="hubId"
                          name="hubId"
                          value={form.hubId}
                          onChange={(e) => updateField('hubId', e.target.value)}
                          aria-invalid={Boolean(fieldErrors.hubId)}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-[#080808] py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
                        >
                          <option value="">
                            {hubs.length > 0 ? 'Choose a hub...' : 'No hubs currently listed'}
                          </option>
                          {hubs.map((hub) => (
                            <option key={hub.id} value={hub.id}>
                              {hub.name} — {hub.cityArea}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.hubId && (
                          <p className="mt-1.5 font-mono text-xs text-rose-400">{fieldErrors.hubId}</p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="pickupArea"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Pickup Area</span>
                        </label>
                        <input
                          id="pickupArea"
                          name="pickupArea"
                          type="text"
                          maxLength={160}
                          value={form.pickupArea}
                          onChange={(e) => updateField('pickupArea', e.target.value)}
                          placeholder="Neighborhood or sector"
                          aria-invalid={Boolean(fieldErrors.pickupArea)}
                          aria-describedby={fieldErrors.pickupArea ? 'pickupArea-err' : undefined}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                        {fieldErrors.pickupArea && (
                          <p id="pickupArea-err" className="mt-1.5 font-mono text-xs text-rose-400">
                            {fieldErrors.pickupArea}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="grid gap-8 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="submitterName"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <User className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Contact Name</span>
                        </label>
                        <input
                          id="submitterName"
                          name="submitterName"
                          type="text"
                          autoComplete="name"
                          required
                          maxLength={120}
                          value={form.submitterName}
                          onChange={(e) => updateField('submitterName', e.target.value)}
                          placeholder="Your name or organization"
                          aria-invalid={Boolean(fieldErrors.submitterName)}
                          aria-describedby={fieldErrors.submitterName ? 'name-err' : undefined}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                        {fieldErrors.submitterName && (
                          <p id="name-err" className="mt-1.5 font-mono text-xs text-rose-400">
                            {fieldErrors.submitterName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="submitterEmail"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Email {form.intakeMethod === 'PICKUP' ? '(or Phone)' : '(Optional)'}</span>
                        </label>
                        <input
                          id="submitterEmail"
                          name="submitterEmail"
                          type="email"
                          autoComplete="email"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          value={form.submitterEmail}
                          onChange={(e) => updateField('submitterEmail', e.target.value)}
                          placeholder="you@example.com"
                          aria-invalid={Boolean(fieldErrors.submitterEmail)}
                          aria-describedby={fieldErrors.submitterEmail ? 'email-err' : undefined}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                        {fieldErrors.submitterEmail && (
                          <p id="email-err" className="mt-1.5 font-mono text-xs text-rose-400">
                            {fieldErrors.submitterEmail}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="contactPhone"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Phone {form.intakeMethod === 'PICKUP' ? '(or Email)' : '(Optional)'}</span>
                        </label>
                        <input
                          id="contactPhone"
                          name="contactPhone"
                          type="tel"
                          autoComplete="tel"
                          value={form.contactPhone}
                          onChange={(e) => updateField('contactPhone', e.target.value)}
                          placeholder="+91 98765 43210"
                          aria-invalid={Boolean(fieldErrors.contactPhone)}
                          aria-describedby={fieldErrors.contactPhone ? 'phone-err' : undefined}
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                        {fieldErrors.contactPhone && (
                          <p id="phone-err" className="mt-1.5 font-mono text-xs text-rose-400">
                            {fieldErrors.contactPhone}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="submitterNotes"
                          className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#777777]" strokeWidth={1.5} aria-hidden="true" />
                          <span>Notes (Optional)</span>
                        </label>
                        <textarea
                          id="submitterNotes"
                          name="submitterNotes"
                          rows={1}
                          maxLength={500}
                          value={form.submitterNotes}
                          onChange={(e) => updateField('submitterNotes', e.target.value)}
                          placeholder="Private handling or access notes"
                          className="mt-2 w-full border-b border-[#2A2A2A] bg-transparent py-2.5 text-sm text-[#F5F5EB] placeholder-[#555555] focus:border-[#D4FF00] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1F1F1F] pt-6">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-2 border border-[#333333] px-5 py-3 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase hover:border-[#D4FF00]"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>BACK</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNextStep(4)}
                        className="inline-flex items-center gap-2 bg-[#D4FF00] px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                      >
                        <span>REVIEW &amp; CONFIRM</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: REVIEW & CONFIRM */}
                {step === 4 && (
                  <div className="mx-auto max-w-2xl space-y-6">
                    <p className="font-mono text-[11px] tracking-[0.16em] text-[#888888] uppercase">
                      Review
                    </p>

                    <div className="space-y-8 border border-[#242424] bg-[#0D0D0D] p-6 sm:p-8">
                      {/* Visual Header */}
                      <div className="grid items-center gap-6 sm:grid-cols-12">
                        {selectedItem && (
                          <div className="sm:col-span-5">
                            <CategoryImage
                              slug={selectedItem.slug}
                              name={selectedItem.name}
                              variant="line"
                            />
                          </div>
                        )}

                        <div className="space-y-4 sm:col-span-7">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h2 className="font-display text-4xl leading-none tracking-wide text-[#F5F5EB] uppercase">
                                {selectedItem?.name || '—'}
                              </h2>
                              {form.customLabel.trim() && (
                                <p className="mt-1.5 font-mono text-xs text-[#888888]">
                                  {form.customLabel.trim()}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="font-mono text-[11px] tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
                            >
                              Edit
                            </button>
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <ConditionGlyph value={form.condition} selected />
                            <div>
                              <p className="font-mono text-[10px] text-[#777777] uppercase">
                                Condition
                              </p>
                              <p className="font-mono text-sm text-[#F5F5EB]">
                                {CONDITION_OPTIONS.find((c) => c.value === form.condition)?.label ||
                                  form.condition}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 2-Column Details Grid */}
                      <dl className="grid gap-x-8 gap-y-6 border-t border-[#1F1F1F] pt-6 sm:grid-cols-2">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <dt className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                              Quantity
                            </dt>
                            <dd className="mt-1.5 text-sm text-[#F5F5EB]">
                              {form.quantity} unit{Number(form.quantity) === 1 ? '' : 's'}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="font-mono text-[11px] tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
                          >
                            Edit
                          </button>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <dt className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                              Source
                            </dt>
                            <dd className="mt-1.5 text-sm text-[#F5F5EB]">
                              {SOURCE_OPTIONS.find((s) => s.value === form.sourceType)?.label ||
                                form.sourceType}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="font-mono text-[11px] tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
                          >
                            Edit
                          </button>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <dt className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                              Handover
                            </dt>
                            <dd className="mt-1.5 text-sm text-[#F5F5EB]">
                              {form.intakeMethod === 'DROP_OFF'
                                ? `Drop-Off · ${selectedHub?.name || 'Selected hub'}`
                                : `Pickup · ${form.pickupArea}`}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(3)}
                            className="font-mono text-[11px] tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
                          >
                            Edit
                          </button>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <dt className="font-mono text-[10px] tracking-[0.16em] text-[#777777] uppercase">
                              Contact (Private)
                            </dt>
                            <dd className="mt-1.5 text-sm text-[#F5F5EB]">
                              {form.submitterName}
                              {form.contactPhone ? ` · ${form.contactPhone}` : ''}
                              {form.submitterEmail ? ` · ${form.submitterEmail}` : ''}
                            </dd>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(3)}
                            className="font-mono text-[11px] tracking-wider text-[#888888] uppercase hover:text-[#D4FF00]"
                          >
                            Edit
                          </button>
                        </div>
                      </dl>

                      {selectedItem?.hazardLevel === 'HIGH' && (
                        <div className="space-y-3 border-t border-[#1F1F1F] pt-6 text-xs">
                          <p className="flex items-start gap-2.5 leading-5 text-[#A3A39B]">
                            <ShieldAlert
                              className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                              aria-hidden="true"
                            />
                            <span>
                              {selectedItem.hazardWarning ||
                                selectedItem.safetyWarning ||
                                'Handle intact and avoid damaging glass or battery cells prior to handoff.'}
                            </span>
                          </p>
                          <label className="flex cursor-pointer items-center gap-2.5 text-[#F5F5EB]">
                            <input
                              type="checkbox"
                              checked={form.hazardAcknowledged}
                              onChange={(e) => updateField('hazardAcknowledged', e.target.checked)}
                              aria-invalid={Boolean(fieldErrors.hazardAcknowledged)}
                              className="h-4 w-4 accent-[#D4FF00]"
                            />
                            <span>
                              I have read the safety notice and will package this item safely before
                              handoff.
                            </span>
                          </label>
                          {fieldErrors.hazardAcknowledged && (
                            <p className="font-mono text-xs text-rose-400">
                              {fieldErrors.hazardAcknowledged}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="inline-flex items-center gap-2 border border-[#333333] px-5 py-3 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase hover:border-[#D4FF00]"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>BACK</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 bg-[#D4FF00] px-6 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00] disabled:opacity-60"
                      >
                        <span>{submitting ? 'SUBMITTING…' : 'SUBMIT REQUEST'}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
