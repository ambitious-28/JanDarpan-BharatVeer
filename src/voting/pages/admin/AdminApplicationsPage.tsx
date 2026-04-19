import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminClient, type ModeratorApplicationRow } from '../../api/adminClient';

export function AdminApplicationsPage() {
  const [rows, setRows] = useState<ModeratorApplicationRow[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await adminClient.listApplications('pending');
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applications');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const approve = async (id: string) => {
    const result = await adminClient.approveApplication(id);
    setMessage(`Approved. Invite link: ${result.inviteLink}`);
    await load();
  };

  const reject = async (id: string) => {
    await adminClient.rejectApplication(id, 'Does not meet verification criteria');
    await load();
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/admin" className="text-sm font-medium text-blue-700">← Back to admin</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Moderator Applications</h1>
      {message ? <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 break-all">{message}</div> : null}
      {error ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="mt-4 space-y-3">
        {rows.map((row) => (
          <article key={row.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-semibold text-slate-900">{row.full_name}</h2>
            <p className="text-sm text-slate-600">{row.email} • {row.designation}</p>
            <p className="text-xs text-slate-500">{row.ministry || 'No ministry provided'}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => approve(row.id)} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">
                Approve
              </button>
              <button onClick={() => reject(row.id)} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white">
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
