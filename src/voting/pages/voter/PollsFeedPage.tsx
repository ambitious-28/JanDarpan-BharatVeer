import { Link } from 'react-router-dom';
import { PollCard } from '../../components/PollCard';
import { usePollsFeed } from '../../hooks/usePollsFeed';
import { useVoterSessionContext } from '../../contexts/VoterSessionContext';

export function PollsFeedPage() {
  const { polls, loading, error, refresh } = usePollsFeed();
  const session = useVoterSessionContext();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Public Polls</h1>
          <p className="text-sm text-slate-600">Aadhaar-verified voters can cast or change votes until poll close.</p>
        </div>
        <div className="flex gap-2">
          {session.isAuthenticated ? (
            <Link to="/polls/me" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700">
              My Votes
            </Link>
          ) : (
            <Link to="/polls/verify" className="rounded-lg border border-blue-500 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
              Verify Aadhaar
            </Link>
          )}
          <button
            onClick={refresh}
            className="rounded-lg bg-[var(--gov-navy)] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0f3e77]"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? <div className="rounded-xl bg-white p-4 text-sm text-slate-600">Loading polls...</div> : null}
      {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : null}
      {!loading && !error && polls.length === 0 ? (
        <div className="rounded-xl bg-white p-4 text-sm text-slate-600">No polls are available right now.</div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {polls.map((poll) => (
          <PollCard key={poll.id} poll={poll} />
        ))}
      </div>
    </section>
  );
}
