import { useEffect, useState, type FormEvent } from 'react';
import {
  getAuthStatus,
  loginAdmin,
  setupAdmin,
  type AdminAuthStatus,
} from '../../lib/adminApi';
import type { AppView } from '../Navbar';
import { inputClassName } from './AdminUi';

interface AdminLoginViewProps {
  onAuthenticated: (email: string) => void;
  onNavigatePublic: (view: AppView, sectionId?: string) => void;
}

export function AdminLoginView({ onAuthenticated, onNavigatePublic }: AdminLoginViewProps) {
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const res = await getAuthStatus();
        if (!active) return;
        setStatus(res);
        if (res.authenticated && res.admin) {
          onAuthenticated(res.admin.email);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to verify session status.');
      } finally {
        if (active) setLoadingStatus(false);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, [onAuthenticated]);

  const isSetupMode = Boolean(status?.needsSetup && !status?.envConfigured);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (isSetupMode) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = isSetupMode
        ? await setupAdmin(cleanEmail, password)
        : await loginAdmin(cleanEmail, password);
      onAuthenticated(result.admin.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface text-on-surface flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigatePublic('home', 'home')}
          className="inline-flex items-center gap-2 rounded-md border border-outline bg-surface-card px-3.5 py-2 font-body text-label-md text-text-secondary hover:border-primary hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Portfolio</span>
        </button>

        <span className="font-mono text-label-sm uppercase tracking-wider text-primary">
          Admin Access
        </span>
      </div>

      <section className="mx-auto my-auto w-full max-w-md py-8">
        <div className="relative overflow-hidden rounded-lg border border-outline bg-surface-secondary p-6 sm:p-8 shadow-2xl">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />

          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-gradient-to-br from-primary to-secondary text-on-primary shadow-md shadow-primary/20">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  {isSetupMode ? 'admin_panel_settings' : 'lock'}
                </span>
              </div>
              <div>
                <h1 className="font-headline text-title-lg text-on-surface">
                  {loadingStatus
                    ? 'Checking Session...'
                    : isSetupMode
                    ? 'Create Initial Admin Account'
                    : 'Admin Sign In'}
                </h1>
                <p className="font-body text-body-sm text-text-secondary">
                  {isSetupMode
                    ? 'Configure your portfolio administrator credentials to unlock the dashboard.'
                    : 'Sign in with your administrator email and password.'}
                </p>
              </div>
            </div>

            {loadingStatus ? (
              <div className="flex items-center justify-center py-10">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-outline border-t-primary" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {isSetupMode && (
                  <div className="rounded-md border border-primary/30 bg-primary-container/50 p-3.5 font-body text-body-sm text-on-primary-container">
                    First-time setup: claim the administrator account now. You can also manage login
                    credentials via server environment variables (<code className="font-mono">ADMIN_EMAIL</code> and{' '}
                    <code className="font-mono">ADMIN_PASSWORD</code>).
                  </div>
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-on-surface">Admin Email</span>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className={inputClassName}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-on-surface">Password</span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isSetupMode ? 'Minimum 8 characters' : 'Enter your password'}
                      className={`${inputClassName} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-title-md">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </label>

                {isSetupMode && (
                  <label className="flex flex-col gap-1.5">
                    <span className="font-body text-label-md text-on-surface">
                      Confirm Password
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className={inputClassName}
                    />
                  </label>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-md border border-error/40 bg-error/10 px-3.5 py-2.5 font-body text-body-sm text-error"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-primary to-secondary px-5 py-3 font-body text-label-lg text-on-primary shadow-lg shadow-primary/20 hover:brightness-110 disabled:opacity-60 transition-all"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {isSetupMode ? 'verified_user' : 'login'}
                  </span>
                  <span>
                    {submitting
                      ? isSetupMode
                        ? 'Creating Account...'
                        : 'Signing In...'
                      : isSetupMode
                      ? 'Create Admin & Continue'
                      : 'Sign In to Dashboard'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="mx-auto w-full max-w-md text-center font-body text-label-sm text-text-secondary">
        Protected by server-side session cookies and password hashing.
      </footer>
    </main>
  );
}
