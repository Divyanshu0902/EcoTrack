import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_LINKS = [
  { to: '/', label: 'HOME', end: true },
  { to: '/submit', label: 'SUBMIT E-WASTE' },
  { to: '/track', label: 'TRACK' },
  { to: '/guide', label: 'GUIDE' },
  { to: '/drop-off', label: 'DROP OFFS' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const linkClass = ({ isActive }) =>
    `relative py-1 font-mono text-xs tracking-[0.14em] uppercase transition-colors ${
      isActive
        ? 'text-[#D4FF00] after:absolute after:inset-x-0 after:-bottom-1 after:h-[2px] after:bg-[#D4FF00]'
        : 'text-[#888888] hover:text-[#F5F5EB]'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#2A2A2A] bg-[#080808]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-3 text-[#F5F5EB] transition-opacity hover:opacity-90"
        >
          <svg
            viewBox="0 0 28 28"
            className="h-7 w-7 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="26" height="26" fill="#1A1A1A" stroke="#444444" strokeWidth="1.5" />
            <path d="M7 7H17V11H11V21H7V7Z" fill="#F5F5EB" />
            <path d="M21 21H13V17H17V11H21V21Z" fill="#D4FF00" />
          </svg>
          <span className="font-display text-2xl tracking-[0.08em] text-[#F5F5EB]">
            ECOTRACK
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          <NavLink to={user ? '/admin' : '/admin/login'} className={linkClass}>
            {user ? 'ADMIN' : 'ADMIN'}
          </NavLink>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex items-center justify-center border border-[#2A2A2A] bg-[#1A1A1A] p-2 text-[#F5F5EB] hover:border-[#D4FF00] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          className="border-t border-[#2A2A2A] bg-[#080808] px-4 py-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `border-l-2 py-1.5 pl-3 font-mono text-xs tracking-[0.14em] uppercase ${
                    isActive
                      ? 'border-[#D4FF00] text-[#D4FF00]'
                      : 'border-transparent text-[#888888] hover:text-[#F5F5EB]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to={user ? '/admin' : '/admin/login'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `border-l-2 py-1.5 pl-3 font-mono text-xs tracking-[0.14em] uppercase ${
                  isActive
                    ? 'border-[#D4FF00] text-[#D4FF00]'
                    : 'border-transparent text-[#888888] hover:text-[#F5F5EB]'
                }`
              }
            >
              {user ? 'ADMIN CONSOLE' : 'ADMIN'}
            </NavLink>
          </div>
        </nav>
      )}
    </header>
  );
}
