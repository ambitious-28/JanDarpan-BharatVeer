import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { moderatorClient } from '../../api/moderatorClient';

export function ModeratorLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setLoading(true);
    setError('');
    try {
      await moderatorClient.login({ email, password });
      navigate('/moderator', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Moderator Login</h1>
        <p className="mt-1 text-sm text-slate-600">Use your accepted invite credentials.</p>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={login} disabled={loading} className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Login
          </button>
          <Link to="/moderator/apply" className="block text-sm font-medium text-blue-700">
            Need access? Apply as moderator
          </Link>
          {error ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        </div>
      </div>
    </section>
  );
}
