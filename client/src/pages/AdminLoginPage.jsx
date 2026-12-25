import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminLoginPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to="/admin" replace />;
  }

  const destination = location.state?.from?.pathname || '/admin';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign-in failed. Check your credentials and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="border border-[#2A2A2A] bg-[#1A1A1A] p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-[#2A2A2A] pb-5">
          <div className="flex h-10 w-10 items-center justify-center border border-[#D4FF00] bg-[#080808] text-[#D4FF00]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#888888] uppercase">
              PROTECTED OPERATOR SESSION
            </p>
            <h1 className="font-display text-3xl tracking-wide text-[#F5F5EB] uppercase">
              ADMIN SIGN IN
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {error && (
            <div
              id="login-error"
              role="alert"
              className="flex items-start gap-2 border border-rose-500/70 bg-[#080808] p-3 font-mono text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
            >
              Email Address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'login-error' : undefined}
              placeholder="admin@ecotrack.local"
              className="mt-1.5 block w-full border border-[#444444] bg-[#080808] px-3.5 py-2.5 font-mono text-xs text-[#F5F5EB] placeholder-[#888888] focus:border-[#D4FF00] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-xs font-semibold tracking-wider text-[#888888] uppercase"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'login-error' : undefined}
              className="mt-1.5 block w-full border border-[#444444] bg-[#080808] px-3.5 py-2.5 font-mono text-xs text-[#F5F5EB] focus:border-[#D4FF00] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 bg-[#D4FF00] px-4 py-3 font-mono text-xs font-bold tracking-[0.16em] text-[#080808] uppercase transition-colors hover:bg-[#B8DF00] disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? 'SIGNING IN…' : 'SIGN IN'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
