import { useState, type FormEvent } from 'react';
import { Eye, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';

export function AdminLoginGate() {
  const { login, enterDemoReviewer } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to authenticate against backend');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoMode = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await enterDemoReviewer();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start Demonstration Mode');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="rounded-lg border border-stonebg-300 bg-white p-6 sm:p-8 shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stonebg-200">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded bg-maroon-50 border border-maroon-200 px-2.5 py-0.5 text-xs font-bold text-maroon-800">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>SIMULATED OPERATIONS CONTROL ROOM</span>
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-maroon-900">
              Temple Operations Dashboard Access
            </h1>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Government Reviewer Read-Only Demonstration Mode */}
          <div className="rounded-lg border-2 border-gold-500/60 bg-ivory-50 p-5 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded bg-maroon-700 px-2.5 py-1 text-xs font-bold text-gold-200">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>GOVERNMENT DEMONSTRATION MODE</span>
              </span>
              <h2 className="mt-3 text-lg font-bold text-maroon-900">
                Read-Only Reviewer Tour
              </h2>
              <p className="mt-2 text-sm text-ink-700 leading-relaxed">
                Recommended for HR&amp;CE officials and evaluators. Explore live simulated zones, Sanctum Guardian diagnostics, analytics, and audit logs without modifying operational configuration.
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleDemoMode}
              className="mt-6 w-full rounded-md bg-maroon-700 px-4 py-3 text-sm font-bold text-white hover:bg-maroon-800 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Starting Demo Session...' : 'Enter Read-Only Demonstration Mode'}
            </button>
          </div>

          {/* Role-Based Operator Sign-In */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-maroon-700" aria-hidden="true" />
              <h2 className="text-lg font-bold text-maroon-900">Authorized Role Sign-In</h2>
            </div>
            <p className="text-xs text-ink-600">
              Sign in with a configured local operator, supervisor, or admin account (see <code className="bg-stonebg-100 px-1 rounded">backend/.env.example</code> for local seed usernames).
            </p>

            <div>
              <label htmlFor="admin-username" className="block text-sm font-semibold text-ink-900">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                placeholder="e.g., operator_demo or supervisor_demo"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-md border border-stonebg-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-ink-900">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-stonebg-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md border border-maroon-700 bg-white px-4 py-2.5 text-sm font-bold text-maroon-800 hover:bg-maroon-50 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Verifying...' : 'Sign In to Control Room'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
