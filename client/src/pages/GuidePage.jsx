import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ChevronDown, HardDrive, Info } from 'lucide-react';
import pcbCloseupImg from '../assets/pcb-closeup.jpg';
import { fetchItemTypes } from '../services/publicApi.js';
import { CategoryImage } from '../components/CategoryImage.jsx';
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

  const hasDraftItems = items.some((i) => i.reviewStatus === 'DRAFT_PLACEHOLDER');

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      {/* SPLIT EDITORIAL HERO */}
      <section className="border-b border-[#1F1F1F]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid border-x border-[#1F1F1F] lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-12 lg:col-span-6">
              <div>
                <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
                  PREPARATION &amp; HAZARDS
                </p>
                <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase sm:text-7xl">
                  KNOW YOUR
                  <br />
                  E-WASTE <span className="text-[#D4FF00]">/</span>
                </h1>
                <p className="mt-5 max-w-md text-sm leading-6 text-[#888888]">
                  Review hazard levels, data-wipe reminders, and preparation checklists before
                  handing off electronics.
                </p>
              </div>

              <div className="mt-8">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 bg-[#D4FF00] px-5 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                >
                  <span>EXPLORE CATEGORIES</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="border-t border-[#1F1F1F] p-6 sm:p-10 lg:col-span-6 lg:border-l lg:border-t-0">
              <div className="overflow-hidden bg-[#121212]">
                <img
                  src={pcbCloseupImg}
                  alt="Stacked laptop circuit boards and electronic hardware"
                  className="h-64 w-full object-cover sm:h-80"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH + FILTER + IMAGE-LED CATALOG */}
      <section id="catalog" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-[#1F1F1F] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <search className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 sm:max-w-md">
              <label htmlFor="guide-search" className="sr-only">
                Search e-waste categories
              </label>
              <input
                id="guide-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search laptops, battery, monitors..."
                className="w-full border border-[#2C2C2C] bg-[#111111] px-3.5 py-2.5 font-mono text-xs text-[#F5F5EB] placeholder-[#666666] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by hazard level">
              {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setHazardFilter(level)}
                  className={`px-3.5 py-2 font-mono text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                    hazardFilter === level
                      ? 'bg-[#D4FF00] text-[#080808]'
                      : 'bg-[#121212] text-[#888888] ring-1 ring-[#262626] hover:text-[#F5F5EB]'
                  }`}
                >
                  {level === 'ALL' ? 'All' : level}
                </button>
              ))}
            </div>
          </search>

          {hasDraftItems && (
            <p className="flex items-center gap-2 font-mono text-[11px] text-[#888888]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#888888]" aria-hidden="true" />
              <span>Draft guidance — pending official regional source review.</span>
            </p>
          )}
        </div>

        {loading && (
          <p className="mt-10 font-mono text-xs uppercase tracking-wider text-[#888888]">
            Loading catalog&hellip;
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="mt-8 border-l-2 border-rose-500 bg-[#141414] p-4 font-mono text-xs text-rose-300"
          >
            Could not load disposal guide: {error}
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <p className="mt-10 font-mono text-xs uppercase tracking-wider text-[#888888]">
            No item categories match your current filter.
          </p>
        )}

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col justify-between bg-[#111111] ring-1 ring-[#222222] transition-colors hover:ring-[#3A3A3A]"
            >
              <div>
                <CategoryImage slug={item.slug} name={item.name} />

                <div className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-sans text-lg font-semibold text-[#F5F5EB]">
                      {item.name}
                    </h2>
                    <HazardBadge level={item.hazardLevel} />
                  </div>

                  <p className="mt-2 text-sm leading-6 text-[#888888]">{item.shortDescription}</p>

                  {item.safetyWarning && (
                    <div className="mt-4 flex items-start gap-2.5 border-l-2 border-rose-500/80 bg-[#080808] p-3 text-xs leading-5 text-rose-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                      <span>{item.safetyWarning}</span>
                    </div>
                  )}

                  {item.requiresDataWipe && (
                    <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-amber-300">
                      <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Data-bearing: back up &amp; factory-reset before handoff.</span>
                    </div>
                  )}

                  {/* Progressive Disclosure for Preparation Steps & Provenance */}
                  <details className="mt-5 border-t border-[#1F1F1F] pt-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-[11px] font-semibold tracking-wider text-[#F5F5EB] uppercase hover:text-[#D4FF00]">
                      <span>Preparation &amp; Source Notes</span>
                      <ChevronDown className="h-4 w-4 text-[#888888]" aria-hidden="true" />
                    </summary>

                    <div className="mt-3 space-y-3 text-xs leading-5 text-[#F5F5EB]/80">
                      <ul className="space-y-1.5">
                        {(item.preparationSteps || []).map((step, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono text-[#D4FF00]" aria-hidden="true">
                              /
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="border-t border-[#1F1F1F] pt-2.5 font-mono text-[10px] text-[#888888]">
                        <p>
                          STATUS: {REVIEW_STATUS_LABELS[item.reviewStatus] || item.reviewStatus}
                        </p>
                        <p className="mt-0.5">
                          REGION: {item.regionApplicability}
                          {item.lastReviewedAt
                            ? ` · REVIEWED ${formatDateTime(item.lastReviewedAt)}`
                            : ''}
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
                  </details>
                </div>
              </div>

              <div className="border-t border-[#1F1F1F] px-6 py-4">
                <Link
                  to={`/submit?itemTypeId=${item.id}`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.14em] text-[#D4FF00] uppercase hover:underline"
                >
                  <span>Submit {item.name}</span>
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
