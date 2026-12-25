import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Box, Cpu, RefreshCw, Truck } from 'lucide-react';
import heroEwasteImg from '../assets/hero-ewaste.jpg';
import { apiRequest } from '../services/api.js';
import { fetchHubs, fetchItemTypes } from '../services/publicApi.js';
import { DemoBadge } from '../components/Badges.jsx';

const PROCESS_STAGES = [
  { key: 'INTAKE', label: 'INTAKE', Icon: Box, active: true },
  { key: 'COLLECTION', label: 'COLLECTION', Icon: Truck, active: false },
  { key: 'PROCESSING', label: 'PROCESSING', Icon: Cpu, active: false },
  { key: 'RECOVERY', label: 'RECOVERY', Icon: RefreshCw, active: false },
];

const OVERVIEW_PILLARS = [
  {
    num: '01',
    title: 'PREPARE & SUBMIT',
    body: 'Review hazard warnings and data-wipe checklists, then log a drop-off or pickup request.',
    to: '/submit',
    cta: 'OPEN INTAKE FORM',
  },
  {
    num: '02',
    title: 'TRACE CUSTODY',
    body: 'Receive a high-entropy private tracking link and QR label without exposing personal data.',
    to: '/track',
    cta: 'OPEN TRACKER',
  },
  {
    num: '03',
    title: 'HONEST OUTCOMES',
    body: 'Every state transition distinguishes operator logs, facility references, and DEMO records.',
    to: '/guide',
    cta: 'EXPLORE GUIDE',
  },
];

export function HomePage() {
  const [metrics, setMetrics] = useState({
    itemCount: null,
    hubCount: null,
    dbStatus: 'checking',
  });

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchItemTypes(), fetchHubs(), apiRequest('/health')]).then(
      ([itemsRes, hubsRes, healthRes]) => {
        if (!active) return;
        setMetrics({
          itemCount: itemsRes.status === 'fulfilled' ? itemsRes.value.length : null,
          hubCount: hubsRes.status === 'fulfilled' ? hubsRes.value.length : null,
          dbStatus:
            healthRes.status === 'fulfilled' && healthRes.value?.db === 'connected'
              ? 'ONLINE'
              : 'STANDBY',
        });
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const pad2 = (n) => (n == null ? '--' : String(n).padStart(2, '0'));

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      {/* HERO SECTION: Full-bleed e-waste photo reaching leftward behind condensed typography */}
      <section className="relative overflow-hidden border-b border-[#2A2A2A]">
        {/* Architectural background photo extending across right & reaching left */}
        <div className="pointer-events-none absolute inset-0">
          <img
            src={heroEwasteImg}
            alt="Dismantled smartphone and circuit board internals"
            className="h-full w-full object-cover object-right opacity-85"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/88 to-[#080808]/20"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]/60"
            aria-hidden="true"
          />
        </div>

        {/* Hairline editorial grid frame + corner crosshairs */}
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative border-x border-[#2A2A2A] py-16 sm:py-24 lg:py-28">
            <span
              className="pointer-events-none absolute -left-2 -top-2.5 font-mono text-sm text-[#444444]"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="pointer-events-none absolute -right-2 -top-2.5 font-mono text-sm text-[#444444]"
              aria-hidden="true"
            >
              +
            </span>

            <div className="grid gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
                  E-WASTE TRACKING // CUSTODY LEDGER
                </p>

                <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase sm:text-7xl lg:text-[6.25rem]">
                  GIVE ELECTRONICS
                  <br />
                  A LONGER CYCLE <span className="text-[#D4FF00]">/</span>
                </h1>

                <div className="mt-6 flex max-w-xl items-start gap-4">
                  <span className="mt-1 font-mono text-lg font-bold text-[#D4FF00]" aria-hidden="true">
                    /
                  </span>
                  <p className="text-sm leading-6 text-[#F5F5EB]/80 sm:text-base">
                    Safe preparation, structured intake, and privacy-safe chain-of-custody tracking
                    from handoff to verified outcome.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/submit"
                    className="inline-flex items-center gap-2.5 bg-[#D4FF00] px-6 py-3.5 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                  >
                    <span>SUBMIT E-WASTE</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  <Link
                    to="/track"
                    className="inline-flex items-center gap-2 border border-[#444444] bg-[#080808]/80 px-6 py-3.5 font-mono text-xs font-semibold tracking-[0.16em] text-[#F5F5EB] uppercase transition-colors hover:border-[#D4FF00] hover:text-[#D4FF00]"
                  >
                    <span>TRACK REQUEST</span>
                  </Link>
                </div>
              </div>

              <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
                <div className="border border-[#2A2A2A] bg-[#080808]/80 px-4 py-3 font-mono text-[11px] tracking-wider text-[#888888] uppercase">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 bg-[#D4FF00]" aria-hidden="true" />
                    <span className="text-[#F5F5EB]">192-BIT TOKEN PRIVACY</span>
                  </div>
                  <p className="mt-1 text-[#888888]">ZERO PII ON PUBLIC TRACKING</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GENUINE METRICS + 4-STAGE PROCESS TIMELINE */}
      <section className="border-b border-[#2A2A2A] bg-[#080808]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid border-x border-[#2A2A2A] lg:grid-cols-12">
            {/* Genuine Backend Counts Only (never fabricated) */}
            <div className="grid grid-cols-3 divide-x divide-[#2A2A2A] border-b border-[#2A2A2A] lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="px-4 py-6 sm:px-6">
                <p className="font-display text-4xl leading-none text-[#F5F5EB] sm:text-5xl">
                  {pad2(metrics.itemCount)}
                </p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.14em] text-[#888888] uppercase">
                  ITEM CATEGORIES
                </p>
              </div>
              <div className="px-4 py-6 sm:px-6">
                <p className="font-display text-4xl leading-none text-[#F5F5EB] sm:text-5xl">
                  {pad2(metrics.hubCount)}
                </p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.14em] text-[#888888] uppercase">
                  DEMO HUBS
                </p>
              </div>
              <div className="px-4 py-6 sm:px-6">
                <p className="font-display text-4xl leading-none text-[#D4FF00] sm:text-5xl">
                  {metrics.dbStatus}
                </p>
                <p className="mt-2 font-mono text-[10px] tracking-[0.14em] text-[#888888] uppercase">
                  CUSTODY LEDGER
                </p>
              </div>
            </div>

            {/* Process Timeline: INTAKE -> COLLECTION -> PROCESSING -> RECOVERY */}
            <div className="px-4 py-7 sm:px-8 lg:col-span-7">
              <div className="relative flex items-center justify-between gap-2">
                {/* Connecting baseline */}
                <div
                  className="absolute left-6 right-6 top-[46px] h-[1px] bg-[#444444]"
                  aria-hidden="true"
                />
                <div
                  className="absolute left-6 top-[46px] h-[1px] w-1/4 bg-[#D4FF00]"
                  aria-hidden="true"
                />

                {PROCESS_STAGES.map(({ key, label, Icon, active }) => (
                  <div key={key} className="relative z-10 flex flex-col items-center text-center">
                    <Icon
                      className={`h-5 w-5 ${active ? 'text-[#D4FF00]' : 'text-[#F5F5EB]'}`}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span
                      className={`mt-4 h-3 w-3 rounded-full border-2 bg-[#080808] ${
                        active ? 'border-[#D4FF00]' : 'border-[#F5F5EB]'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`mt-3 font-mono text-[10px] tracking-[0.16em] uppercase sm:text-xs ${
                        active ? 'text-[#D4FF00]' : 'text-[#888888]'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS OVERVIEW GRID */}
      <section className="border-b border-[#2A2A2A] bg-[#080808]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="border-x border-[#2A2A2A]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A2A2A] px-6 py-5">
              <h2 className="font-display text-3xl tracking-wide text-[#F5F5EB] uppercase">
                PROCESS OVERVIEW
              </h2>
              <p className="font-mono text-xs tracking-[0.18em] text-[#888888] uppercase">
                INTAKE &rarr; TRACE &rarr; VERIFIED OUTCOME
              </p>
            </div>

            <div className="grid divide-y divide-[#2A2A2A] md:grid-cols-3 md:divide-x md:divide-y-0">
              {OVERVIEW_PILLARS.map((pillar) => (
                <article key={pillar.num} className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="font-display text-4xl leading-none text-[#D4FF00]">{pillar.num}</p>
                    <h3 className="mt-3 font-display text-2xl tracking-wide text-[#F5F5EB] uppercase">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#888888]">{pillar.body}</p>
                  </div>

                  <Link
                    to={pillar.to}
                    className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.14em] text-[#F5F5EB] uppercase transition-colors hover:text-[#D4FF00]"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#D4FF00]" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HONEST DEMO TRANSPARENCY BAR */}
      <section className="bg-[#080808]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 border-x border-[#2A2A2A] bg-[#1A1A1A] px-6 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3 sm:items-center">
              <DemoBadge />
              <p className="text-xs leading-5 text-[#888888]">
                Drop-off hubs and sample records labeled <span className="text-[#F5F5EB]">DEMO</span>{' '}
                are non-operational demonstration entries. Outcomes are never marked verified without
                facility evidence.
              </p>
            </div>
            <Link
              to="/drop-off"
              className="shrink-0 border border-[#444444] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5F5EB] uppercase transition-colors hover:border-[#D4FF00] hover:text-[#D4FF00]"
            >
              VIEW DEMO HUBS
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
