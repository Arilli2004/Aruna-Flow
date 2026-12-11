import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';

const STAFF_ROLES_INFO = [
  '1. Temple Administrator (temple_admin)',
  '2. Temple Registration Employee (reg_clerk)',
  '3. Darshan Gate Verification Employee (gate_verifier)',
  '4. Girivalam Checkpoint Employee (girivalam_officer)',
  '5. Queue Management Supervisor (queue_supervisor)',
  '6. Police / Crowd Safety Officer (police_safety)',
  '7. Emergency Response Supervisor (emergency_sup)',
  '8. Government Read-Only Reviewer (govt_reviewer)',
];

export function AdminLoginPage() {
  const { session, login, enterDemoReviewer, logout } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const s = await login(username.trim(), password);
      if (s.user.role === 'GATE_VERIFIER' || s.user.role === 'GIRIVALAM_OFFICER') {
        navigate('/admin/verification');
      } else {
        navigate('/admin');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Staff authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await enterDemoReviewer();
      navigate('/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start Demonstration Mode');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="rounded-lg border border-stonebg-300 bg-white p-6 sm:p-8 shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stonebg-200">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded bg-maroon-700 px-2.5 py-0.5 text-xs font-bold text-gold-200">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AUTHORIZED STAFF &amp; AUTHORITY PORTAL</span>
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-maroon-900">
              Administration &amp; Checkpoint Staff Login
            </h1>
          </div>
          {session && (
            <button
              type="button"
              onClick={logout}
              className="rounded border border-stonebg-300 px-3 py-1.5 text-xs font-semibold hover:bg-stonebg-100"
            >
              Sign Out ({session.user.username})
            </button>
          )}
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleLogin} className="lg:col-span-6 space-y-4">
            <h2 className="text-lg font-bold text-maroon-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-maroon-700" aria-hidden="true" />
              <span>Role-Based Staff Sign In</span>
            </h2>
            <div>
              <label htmlFor="stf-user" className="block text-sm font-semibold">Staff Username</label>
              <input
                id="stf-user"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., temple_admin, gate_verifier, police_safety"
                className="mt-1 w-full rounded border border-stonebg-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stf-pass" className="block text-sm font-semibold">Password</label>
              <input
                id="stf-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded border border-stonebg-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-maroon-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-maroon-800 disabled:opacity-50"
            >
              {submitting ? 'Authenticating...' : 'Sign In with Staff Credentials'}
            </button>

            <div className="pt-4 border-t border-stonebg-200">
              <button
                type="button"
                disabled={submitting}
                onClick={handleDemo}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-gold-500 bg-ivory-50 px-4 py-2.5 text-sm font-bold text-maroon-900 hover:bg-gold-100"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Enter Read-Only Government Reviewer Demo Mode</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 rounded-lg border border-stonebg-300 bg-ivory-50 p-5 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-maroon-800">
              Supported Least-Privilege Staff Roles
            </h2>
            <p className="text-xs text-ink-600">
              Each account accesses strictly its authorized operations. Police &amp; checkpoint personnel do not access devotee financial/contact PII or alter global capacities.
            </p>
            <ul className="space-y-1.5 text-xs font-medium text-ink-900">
              {STAFF_ROLES_INFO.map((r) => (
                <li key={r} className="rounded bg-white border border-stonebg-200 px-3 py-1.5">
                  {r}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-ink-500">
              Local development seed passwords are configured in <code className="bg-white px-1 rounded">backend/.env.example</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
