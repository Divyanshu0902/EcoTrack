import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, MapPin } from 'lucide-react';
import hubFacilityImg from '../assets/hub-facility.jpg';
import { fetchHubs } from '../services/publicApi.js';
import { DemoBadge } from '../components/Badges.jsx';

export function DropOffPage() {
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchHubs()
      .then((data) => {
        if (active) setHubs(data);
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

  return (
    <div className="bg-[#080808] text-[#F5F5EB]">
      {/* SPLIT INDUSTRIAL HEADER */}
      <section className="border-b border-[#2A2A2A]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid border-x border-[#2A2A2A] lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6">
              <div>
                <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
                  DROP-OFF HUBS // COLLECTION POINTS
                </p>
                <h1 className="mt-4 font-display text-6xl leading-[0.88] tracking-[0.02em] text-[#F5F5EB] uppercase sm:text-7xl">
                  FIND A
                  <br />
                  DROP-OFF HUB <span className="text-[#D4FF00]">/</span>
                </h1>
                <p className="mt-5 max-w-md text-sm leading-6 text-[#888888]">
                  Available collection desks for structured drop-off intake. Verify hours and hub
                  status before scheduling a handoff.
                </p>
              </div>

              <div className="mt-8 border border-[#D4FF00]/40 bg-[#1A1A1A] p-4 font-mono text-xs leading-5 text-[#F5F5EB]">
                <div className="mb-1.5 flex items-center gap-2">
                  <DemoBadge />
                  <span className="text-[#D4FF00] uppercase">DEMONSTRATION NOTICE</span>
                </div>
                <p className="text-[#888888]">
                  Hubs labeled DEMO are non-operational demonstration entries for portfolio review
                  and testing. Do not visit placeholder addresses in person.
                </p>
              </div>
            </div>

            <div className="relative border-t border-[#2A2A2A] p-6 sm:p-10 lg:col-span-6 lg:border-l lg:border-t-0">
              <div className="relative overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A]">
                <img
                  src={hubFacilityImg}
                  alt="Monochrome architectural view of collection depot"
                  className="h-64 w-full object-cover sm:h-80"
                />
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-[#D4FF00] bg-[#080808]/90 p-2.5"
                  aria-hidden="true"
                >
                  <MapPin className="h-6 w-6 text-[#D4FF00]" />
                </div>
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

      {/* HUB DIRECTORY GRID */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loading && (
          <p className="font-mono text-xs uppercase tracking-wider text-[#888888]">
            Loading drop-off hubs&hellip;
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="border border-rose-500/70 bg-[#1A1A1A] p-4 font-mono text-xs text-rose-300"
          >
            Could not load hubs: {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {hubs.map((hub) => (
            <article
              key={hub.id}
              className="flex flex-col justify-between border border-[#2A2A2A] bg-[#1A1A1A] p-6"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-2xl tracking-wide text-[#F5F5EB] uppercase">
                    {hub.name}
                  </h2>
                  {hub.isDemo && <DemoBadge />}
                </div>
                <p className="mt-1 font-mono text-xs tracking-wider text-[#D4FF00] uppercase">
                  {hub.cityArea}
                </p>

                <dl className="mt-5 space-y-3 border-t border-[#2A2A2A] pt-4 text-xs text-[#F5F5EB]/85">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#888888]" aria-hidden="true" />
                    <dd>{hub.address}</dd>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#888888]" aria-hidden="true" />
                    <dd>{hub.hoursText}</dd>
                  </div>
                </dl>

                {hub.disclaimer && (
                  <p className="mt-4 border border-[#2A2A2A] bg-[#080808] p-3 font-mono text-[11px] leading-5 text-[#888888]">
                    {hub.disclaimer}
                  </p>
                )}
              </div>

              <div className="mt-6 border-t border-[#2A2A2A] pt-4">
                <Link
                  to={`/submit?hubId=${hub.id}`}
                  className="inline-flex items-center gap-2 bg-[#D4FF00] px-4 py-2.5 font-mono text-xs font-bold tracking-[0.14em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00]"
                >
                  <span>SCHEDULE DROP-OFF HERE</span>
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
