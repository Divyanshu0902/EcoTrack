import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  ClipboardList,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchAdminRequests, fetchAdminSummary } from '../services/adminApi.js';
import { DemoBadge, HazardBadge, StatusBadge } from '../components/Badges.jsx';
import { STATUS_META, formatDateTime } from '../utils/statusMeta.js';

const INITIAL_FILTERS = {
  q: '',
  status: '',
  hazardLevel: '',
  intakeMethod: '',
  isDemo: '',
  page: 1,
};

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [summary, setSummary] = useState(null);
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryRes, listRes] = await Promise.all([
        fetchAdminSummary(),
        fetchAdminRequests({
          q: filters.q || undefined,
          status: filters.status || undefined,
          hazardLevel: filters.hazardLevel || undefined,
          intakeMethod: filters.intakeMethod || undefined,
          isDemo: filters.isDemo === '' ? undefined : filters.isDemo,
          page: filters.page,
          limit: 15,
        }),
      ]);
      setSummary(summaryRes);
      setRequests(listRes.data || []);
      setPagination(listRes.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Could not load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function resetFilters() {
    setSearchInput('');
    setFilters(INITIAL_FILTERS);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  const completedCount = summary
    ? (summary.byStatus?.RECYCLED || 0) + (summary.byStatus?.REUSED || 0)
    : 0;

  const statusEntries = Object.entries(STATUS_META).map(([key, meta]) => ({
    key,
    label: meta.label,
    count: summary?.byStatus?.[key] || 0,
  }));
  const maxStatusCount = Math.max(1, ...statusEntries.map((s) => s.count));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2A2A2A] pb-6">
        <div>
          <p className="font-mono text-xs tracking-[0.22em] text-[#888888] uppercase">
            ADMIN DASHBOARD // {user?.email} ({user?.role})
          </p>
          <h1 className="mt-2 font-display text-5xl tracking-wide text-[#F5F5EB] uppercase sm:text-6xl">
            OPERATIONS OVERVIEW <span className="text-[#D4FF00]">/</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 border border-[#444444] bg-[#1A1A1A] px-3.5 py-2 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase hover:border-[#D4FF00] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 border border-[#444444] bg-[#080808] px-3.5 py-2 font-mono text-xs font-semibold tracking-wider text-[#F5F5EB] uppercase hover:border-[#D4FF00] hover:text-[#D4FF00] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loggingOut ? 'Signing out…' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 border border-rose-500/70 bg-[#1A1A1A] p-4 font-mono text-xs text-rose-300"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Summary Blocks (Real Database Counts Only) */}
      <section aria-label="Request summary metrics" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-5">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#888888] uppercase">
            TOTAL REQUESTS
          </p>
          <p className="mt-2 font-display text-5xl leading-none text-[#F5F5EB]">
            {summary ? summary.totalRequests : '—'}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#888888]">
            {summary ? `${summary.realRequests} LIVE · ${summary.demoRequests} DEMO` : 'Loading…'}
          </p>
        </div>

        <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-5">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#888888] uppercase">
              HIGH HAZARD
            </p>
            <ShieldAlert className="h-4 w-4 text-rose-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-5xl leading-none text-rose-400">
            {summary ? summary.highHazardCount : '—'}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#888888]">LITHIUM &amp; SPECIALIST ITEMS</p>
        </div>

        <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-5">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#888888] uppercase">
            AWAITING ACTION
          </p>
          <p className="mt-2 font-display text-5xl leading-none text-[#D4FF00]">
            {summary ? (summary.byStatus?.SUBMITTED || 0) + (summary.byStatus?.SCHEDULED || 0) : '—'}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#888888]">
            {summary
              ? `${summary.byStatus?.SUBMITTED || 0} SUBMITTED · ${summary.byStatus?.SCHEDULED || 0} SCHEDULED`
              : 'Loading…'}
          </p>
        </div>

        <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-5">
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#888888] uppercase">
            RECYCLED / REUSED
          </p>
          <p className="mt-2 font-display text-5xl leading-none text-[#D4FF00]">
            {summary ? completedCount : '—'}
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#888888]">
            {summary
              ? `${summary.byIntakeMethod?.DROP_OFF || 0} DROP-OFF · ${summary.byIntakeMethod?.PICKUP || 0} PICKUP`
              : 'Loading…'}
          </p>
        </div>
      </section>

      {/* Genuine Status Distribution Bar Chart (Zero Fabricated Metrics) */}
      {summary && (
        <section
          aria-label="Status distribution"
          className="mt-6 border border-[#2A2A2A] bg-[#1A1A1A] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2A2A] pb-3">
            <h2 className="font-mono text-xs font-semibold tracking-[0.18em] text-[#F5F5EB] uppercase">
              LIVE STATUS DISTRIBUTION (POSTGRESQL)
            </h2>
            <span className="font-mono text-[11px] text-[#888888] uppercase">
              {summary.totalRequests} TOTAL RECORDS
            </span>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-8">
            {statusEntries.map((item) => {
              const heightPct = item.count === 0 ? 6 : Math.max(16, Math.round((item.count / maxStatusCount) * 100));
              return (
                <div key={item.key} className="flex flex-col items-center">
                  <span className="font-mono text-xs font-bold text-[#F5F5EB]">{item.count}</span>
                  <div className="mt-2 flex h-20 w-full items-end border border-[#2A2A2A] bg-[#080808] p-1">
                    <div
                      className={`w-full transition-all ${item.count > 0 ? 'bg-[#D4FF00]' : 'bg-[#2A2A2A]'}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="mt-2 text-center font-mono text-[9px] tracking-wider text-[#888888] uppercase">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <search className="mt-6 border border-[#2A2A2A] bg-[#1A1A1A] p-4">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="admin-search" className="sr-only">
              Search by reference code, submitter name, or email
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#888888]" aria-hidden="true" />
              <input
                id="admin-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reference (ECO-...), name, email"
                className="w-full border border-[#444444] bg-[#080808] py-2.5 pl-9 pr-3 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-status" className="sr-only">Filter by status</label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="w-full border border-[#444444] bg-[#080808] px-3 py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>{meta.label}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-hazard" className="sr-only">Filter by hazard level</label>
            <select
              id="filter-hazard"
              value={filters.hazardLevel}
              onChange={(e) => updateFilter('hazardLevel', e.target.value)}
              className="w-full border border-[#444444] bg-[#080808] px-3 py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
            >
              <option value="">All Hazards</option>
              <option value="HIGH">High Hazard</option>
              <option value="MEDIUM">Medium Hazard</option>
              <option value="LOW">Low Hazard</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-intake" className="sr-only">Filter by intake method</label>
            <select
              id="filter-intake"
              value={filters.intakeMethod}
              onChange={(e) => updateFilter('intakeMethod', e.target.value)}
              className="w-full border border-[#444444] bg-[#080808] px-3 py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
            >
              <option value="">All Intake</option>
              <option value="DROP_OFF">Drop-off</option>
              <option value="PICKUP">Pickup</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <button
              type="submit"
              className="flex-1 bg-[#D4FF00] px-3 py-2.5 font-mono text-xs font-bold tracking-wider text-[#080808] uppercase hover:bg-[#B8DF00]"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="border border-[#444444] bg-[#080808] px-3 py-2.5 font-mono text-xs font-semibold text-[#F5F5EB] uppercase hover:border-[#D4FF00]"
            >
              Reset
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#888888]">
          <span className="uppercase">Scope:</span>
          {[
            { value: '', label: 'All records' },
            { value: 'false', label: 'Live only' },
            { value: 'true', label: 'DEMO only' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateFilter('isDemo', opt.value)}
              className={`border px-2.5 py-1 uppercase transition-colors ${
                filters.isDemo === opt.value
                  ? 'border-[#D4FF00] bg-[#D4FF00] font-bold text-[#080808]'
                  : 'border-[#444444] bg-[#080808] text-[#888888] hover:text-[#F5F5EB]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </search>

      {/* Requests Table */}
      <div className="mt-6 overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A]">
        {loading ? (
          <div className="p-12 text-center font-mono text-xs uppercase tracking-wider text-[#888888]">
            Loading e-waste requests&hellip;
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="mx-auto h-7 w-7 text-[#888888]" aria-hidden="true" />
            <p className="mt-3 font-mono text-xs font-bold uppercase text-[#F5F5EB]">
              No matching requests found
            </p>
            <p className="mt-1 text-xs text-[#888888]">
              Try clearing filters or searching a different reference code.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#2A2A2A] text-left text-sm">
              <thead className="bg-[#080808] font-mono text-[11px] font-semibold tracking-wider text-[#888888] uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3.5">Reference</th>
                  <th scope="col" className="px-4 py-3.5">Item &amp; Submitter</th>
                  <th scope="col" className="px-4 py-3.5">Intake</th>
                  <th scope="col" className="px-4 py-3.5">Hazard</th>
                  <th scope="col" className="px-4 py-3.5">Status</th>
                  <th scope="col" className="px-4 py-3.5">Submitted</th>
                  <th scope="col" className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#222222]">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-[#F5F5EB]">
                      <div className="flex items-center gap-2">
                        <span>{req.referenceCode}</span>
                        {req.isDemo && <DemoBadge />}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-medium text-[#F5F5EB]">
                        {req.itemType?.name || 'Unknown item'}
                      </p>
                      <p className="font-mono text-[11px] text-[#888888]">
                        QTY {req.quantity} · {req.submitterName}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#F5F5EB]/85">
                      {req.intakeMethod === 'DROP_OFF' ? 'DROP-OFF' : 'PICKUP'}
                      {req.hub ? (
                        <span className="block text-[11px] text-[#888888]">{req.hub.name}</span>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <HazardBadge level={req.itemType?.hazardLevel || 'LOW'} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] text-[#888888]">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <Link
                        to={`/admin/requests/${req.id}`}
                        className="inline-flex items-center gap-1 border border-[#444444] bg-[#080808] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#D4FF00] uppercase hover:border-[#D4FF00]"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#2A2A2A] bg-[#080808] px-4 py-3 font-mono text-xs text-[#888888]">
            <span>
              PAGE {pagination.page} OF {pagination.totalPages} ({pagination.total} TOTAL)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                className="border border-[#444444] bg-[#1A1A1A] px-3 py-1 uppercase text-[#F5F5EB] hover:border-[#D4FF00] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="border border-[#444444] bg-[#1A1A1A] px-3 py-1 uppercase text-[#F5F5EB] hover:border-[#D4FF00] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
