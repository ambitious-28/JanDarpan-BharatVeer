import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { moderatorClient } from '../../api/moderatorClient';

export function ModeratorAcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [ministry, setMinistry] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const token = searchParams.get('token') || '';

  const accept = async () => {
    setLoading(true);
    setError('');
    try {
      await moderatorClient.acceptInvite({
        inviteToken: token,
        password,
        full_name: fullName || undefined,
        designation,
        ministry: ministry || undefined,
      });
      navigate('/moderator', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept invite');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Accept Moderator Invite</h1>
        <p className="mt-1 text-sm text-slate-600">Set your profile and password to activate access.</p>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Ministry" value={ministry} onChange={(e) => setMinistry(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={accept} disabled={!token || loading} className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Activate Account
          </button>
          {error ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        </div>
      </div>
    </section>
  );
}
