import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, HardDrive, Info } from 'lucide-react';
import pcbCloseupImg from '../assets/pcb-closeup.jpg';
import { fetchItemTypes } from '../services/publicApi.js';
import { HazardBadge } from '../components/Badges.jsx';
import { REVIEW_STATUS_LABELS, formatDateTime } from '../utils/statusMeta.js';

export function GuidePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hazardFilter, setHazardFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchItemTypes()
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const normalizeToken = (word) => {
    if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
    return word;
  };

  const filtered = items.filter((item) => {
    if (hazardFilter !== 'ALL' && item.hazardLevel !== hazardFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const qNorm = normalizeToken(q);
      const haystack = [
        item.name,
        item.shortDescription,
        item.safetyWarning || '',
        ...(item.preparationSteps || []),
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(q)) return true;
      return haystack
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .some((w) => normalizeToken(w).includes(qNorm));
    }
    return true;
  });

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      {/* SPLIT EDITORIAL HERO */}
      <section className="border-b border-[#2A2A2A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid border-x border-[#2A2A2A] lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
              <div>
                <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
                  GUIDE // PREPARATION &amp; HAZARDS
                </p>
                <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase sm:text-7xl">
                  KNOW YOUR
                  <br />
                  E-WASTE <span className="text-[#D4FF00]">/</span>
                </h1>
                <p className="mt-5 max-w-md text-sm leading-6 text-[#888888]">
                  Identify hazard levels, review data-wipe reminders, and follow safe handling
                  checklists before handing off electronics.
                </p>
              </div>

              <div className="mt-8">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 bg-[#D4FF00] px-5 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                >
                  <span>EXPLORE GUIDE</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="relative border-t border-[#2A2A2A] p-6 sm:p-10 lg:col-span-6 lg:border-l lg:border-t-0">
              <div className="relative overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A]">
                <img
                  src={pcbCloseupImg}
                  alt="Stacked laptop circuit boards and electronic hardware"
                  className="h-64 w-full object-cover sm:h-80"
                />
                <span
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-[#D4FF00]"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[#D4FF00]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH + FILTER + CATALOG */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <search className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#1A1A1A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label htmlFor="guide-search" className="sr-only">
              Search e-waste categories
            </label>
            <input
              id="guide-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search laptops, battery, monitors, data wipe..."
              className="w-full border border-[#444444] bg-[#080808] px-3.5 py-2.5 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by hazard level">
            {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setHazardFilter(level)}
                className={`border px-3 py-2 font-mono text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                  hazardFilter === level
                    ? 'border-[#D4FF00] bg-[#D4FF00] text-[#080808]'
                    : 'border-[#444444] bg-[#080808] text-[#F5F5EB] hover:border-[#D4FF00]'
                }`}
              >
                {level === 'ALL' ? 'All Levels' : level}
              </button>
            ))}
          </div>
        </search>

        {loading && (
          <p className="mt-8 font-mono text-xs uppercase tracking-wider text-[#888888]">
            Loading item catalog&hellip;
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="mt-6 border border-rose-500/70 bg-[#1A1A1A] p-4 font-mono text-xs text-rose-300"
          >
            Could not load disposal guide: {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <p className="mt-8 border border-[#2A2A2A] bg-[#1A1A1A] p-6 font-mono text-xs uppercase tracking-wider text-[#888888]">
            No item categories match your current filter.
          </p>
        )}

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between border border-[#2A2A2A] bg-[#1A1A1A] p-6 transition-colors hover:border-[#444444]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-2xl tracking-wide text-[#F5F5EB] uppercase">
                    {item.name}
                  </h2>
                  <HazardBadge level={item.hazardLevel} />
                </div>
                <p className="mt-2 text-sm leading-6 text-[#888888]">{item.shortDescription}</p>

                {item.safetyWarning && (
                  <div className="mt-4 flex items-start gap-2.5 border border-rose-500/60 bg-[#080808] p-3 text-xs leading-5 text-rose-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{item.safetyWarning}</span>
                  </div>
                )}

                {item.requiresDataWipe && (
                  <div className="mt-3 flex items-center gap-2 border border-amber-500/60 bg-[#080808] px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-amber-300">
                    <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Data-bearing device: back up and factory-reset before handoff.</span>
                  </div>
                )}

                <div className="mt-5">
                  <h3 className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#D4FF00] uppercase">
                    PREPARATION CHECKLIST
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-[#F5F5EB]/85">
                    {(item.preparationSteps || []).map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-[#D4FF00]" aria-hidden="true">
                          /
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 border-t border-[#2A2A2A] pt-4">
                <div className="flex items-start gap-2 font-mono text-[11px] text-[#888888]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p>
                      <span className="text-[#F5F5EB]">PROVENANCE:</span>{' '}
                      {item.sourceName && !item.sourceName.startsWith('Draft Placeholder')
                        ? `${item.sourceName} · `
                        : ''}
                      {REVIEW_STATUS_LABELS[item.reviewStatus] || item.reviewStatus}
                    </p>
                    <p className="mt-0.5">
                      REGION: {item.regionApplicability}
                      {item.lastReviewedAt ? ` · REVIEWED ${formatDateTime(item.lastReviewedAt)}` : ''}
                    </p>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-[#D4FF00] underline"
                      >
                        Official reference
                      </a>
                    )}
                  </div>
                </div>

                <Link
                  to={`/submit?itemTypeId=${item.id}`}
                  className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.14em] text-[#D4FF00] uppercase hover:underline"
                >
                  <span>SUBMIT {item.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
