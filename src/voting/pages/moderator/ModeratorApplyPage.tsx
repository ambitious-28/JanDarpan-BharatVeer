import { useState } from 'react';
import { moderatorClient } from '../../api/moderatorClient';

export function ModeratorApplyPage() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [ministry, setMinistry] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const result = await moderatorClient.apply({
        email,
        full_name: fullName,
        designation,
        ministry,
        notes,
      });
      setMessage(`Application submitted. Reference: ${result.applicationId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Moderator Application</h1>
        <p className="mt-1 text-sm text-slate-600">For verified government officials requesting poll publishing access.</p>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Official Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} />
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Ministry" value={ministry} onChange={(e) => setMinistry(e.target.value)} />
          <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Notes (optional)" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <button onClick={submit} disabled={loading} className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Submit Application
          </button>
          {message ? <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        </div>
      </div>
    </section>
  );
}
