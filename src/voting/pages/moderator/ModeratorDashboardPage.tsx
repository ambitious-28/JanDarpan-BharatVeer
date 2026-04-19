import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { moderatorClient } from '../../api/moderatorClient';
import type { Poll } from '../../types';

export function ModeratorDashboardPage() {
  const navigate = useNavigate();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await moderatorClient.getOwnPolls();
      setPolls(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load polls');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const logout = async () => {
    await moderatorClient.logout();
    navigate('/moderator/login', { replace: true });
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-slate-900">Moderator Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/moderator/polls/new" className="rounded-lg bg-[var(--gov-navy)] px-3 py-2 text-sm font-semibold text-white">
            Create Poll
          </Link>
          <button onClick={logout} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white">
            Logout
          </button>
        </div>
      </div>

      {loading ? <div className="rounded-xl bg-white p-4 text-sm text-slate-600">Loading polls...</div> : null}
      {error ? <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-3 md:grid-cols-2">
        {polls.map((poll) => (
          <article key={poll.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-base font-semibold text-slate-900">{poll.title}</h2>
            <p className="mt-1 text-xs text-slate-600">
              Status: {poll.computed_status || poll.status} | Votes: {poll.vote_count ?? 0}
            </p>
            <Link to={`/moderator/polls/${poll.id}`} className="mt-3 inline-block text-sm font-semibold text-blue-700">
              Manage →
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
