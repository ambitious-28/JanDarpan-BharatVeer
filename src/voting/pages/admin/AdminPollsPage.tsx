import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminClient } from '../../api/adminClient';
import type { Poll } from '../../types';

export function AdminPollsPage() {
  const [rows, setRows] = useState<Poll[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await adminClient.listPolls();
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load polls');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const removePoll = async (id: string) => {
    await adminClient.removePoll(id, 'Removed by admin action');
    await load();
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/admin" className="text-sm font-medium text-blue-700">← Back to admin</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">All Polls</h1>
      {error ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {rows.map((row) => (
          <article key={row.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-semibold text-slate-900">{row.title}</h2>
            <p className="text-xs text-slate-600">
              Status: {row.computed_status || row.status} | Votes: {row.vote_count ?? 0}
            </p>
            <button onClick={() => removePoll(row.id)} className="mt-3 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white">
              Remove Poll
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
