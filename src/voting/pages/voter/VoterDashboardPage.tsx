import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { votingClient } from '../../api/votingClient';
import { VoteReceipt } from '../../components/VoteReceipt';
import { useVoterSessionContext } from '../../contexts/VoterSessionContext';
import { formatVoteChoice } from '../../lib/choice';
import type { VoteHistoryItem, VoteListItem } from '../../types';

export function VoterDashboardPage() {
  const navigate = useNavigate();
  const session = useVoterSessionContext();
  const [rows, setRows] = useState<VoteListItem[]>([]);
  const [historyByPoll, setHistoryByPoll] = useState<Record<string, VoteHistoryItem[]>>({});
  const [openHistoryPollId, setOpenHistoryPollId] = useState<string | null>(null);
  const [historyLoadingPollId, setHistoryLoadingPollId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const sortedRows = useMemo(
    () =>
      [...rows].sort(
        (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      ),
    [rows],
  );

  const summary = useMemo(() => {
    const total = sortedRows.length;
    const changed = sortedRows.filter((row) => row.vote_changed).length;
    const active = sortedRows.filter((row) => row.poll_computed_status === 'active').length;
    return { total, changed, active };
  }, [sortedRows]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await votingClient.getMyVotes();
        setRows(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load vote history');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const logout = async () => {
    await votingClient.logout();
    session.clear();
    navigate('/polls', { replace: true });
  };

  const loadHistoryForPoll = async (pollId: string) => {
    if (historyByPoll[pollId]) {
      setOpenHistoryPollId((current) => (current === pollId ? null : pollId));
      return;
    }
    setHistoryLoadingPollId(pollId);
    try {
      const history = await votingClient.getMyVoteHistory(pollId);
      setHistoryByPoll((prev) => ({ ...prev, [pollId]: history }));
      setOpenHistoryPollId(pollId);
    } finally {
      setHistoryLoadingPollId(null);
    }
  };

  const statusClass = (status: string) => {
    if (status === 'active') return 'bg-emerald-100 text-emerald-800';
    if (status === 'closed') return 'bg-slate-200 text-slate-700';
    if (status === 'scheduled') return 'bg-blue-100 text-blue-700';
    return 'bg-rose-100 text-rose-700';
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Votes</h1>
          <p className="text-sm text-slate-600">Receipts remain verifiable even if a poll is removed by admin.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/polls" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700">
            Browse Polls
          </Link>
          <button onClick={logout} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-semibold text-white">
            Logout
          </button>
        </div>
      </div>

      {loading ? <div className="rounded-xl bg-white p-4 text-sm text-slate-600">Loading vote history...</div> : null}
      {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : null}
      {!loading && !error && rows.length === 0 ? (
        <div className="rounded-xl bg-white p-4 text-sm text-slate-600">No votes recorded yet.</div>
      ) : null}

      {!loading && !error && rows.length > 0 ? (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Votes</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Changed Votes</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{summary.changed}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Poll Votes</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{summary.active}</p>
          </div>
        </div>
      ) : null}

      <div className="space-y-4">
        {sortedRows.map((row) => {
          const choiceLines = formatVoteChoice(row.choice, row.question_type, row.options);
          const historyRows = historyByPoll[row.poll_id] || [];
          const historyOpen = openHistoryPollId === row.poll_id;
          return (
            <article key={row.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold text-slate-900">{row.poll_title}</h2>
                <span className={`rounded-md px-2 py-1 text-xs font-semibold ${statusClass(row.poll_computed_status)}`}>
                  {row.poll_computed_status}
                </span>
              </div>

              {row.poll_description ? (
                <p className="mb-2 text-sm text-slate-600">{row.poll_description}</p>
              ) : null}

              <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">What You Voted</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {choiceLines.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-800 ring-1 ring-blue-200"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mb-2 grid gap-1 text-xs text-slate-600">
                <p>Question type: {row.question_type}</p>
                <p>Cast at: {new Date(row.cast_at).toLocaleString()}</p>
                <p>Last updated: {new Date(row.updated_at).toLocaleString()}</p>
                {row.vote_changed ? <p className="font-semibold text-amber-700">You changed this vote after the initial cast.</p> : null}
              </div>

              {row.removed_reason ? (
                <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  Poll removed by admin: {row.removed_reason}
                </div>
              ) : null}

              <div className="mb-3 flex flex-wrap gap-2">
                <Link
                  to={`/polls/${row.poll_id}`}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-400"
                >
                  Open Poll
                </Link>
                {row.vote_changed ? (
                  <button
                    onClick={() => loadHistoryForPoll(row.poll_id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-400"
                    disabled={historyLoadingPollId === row.poll_id}
                  >
                    {historyLoadingPollId === row.poll_id
                      ? 'Loading history...'
                      : historyOpen
                        ? 'Hide Change History'
                        : 'View Change History'}
                  </button>
                ) : null}
              </div>

              {historyOpen && historyRows.length > 0 ? (
                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Vote Timeline</p>
                  <div className="space-y-2">
                    {historyRows.map((entry) => {
                      const prevText = entry.previous_choice
                        ? formatVoteChoice(entry.previous_choice, row.question_type, row.options).join(', ')
                        : 'None (first vote)';
                      const nextText = formatVoteChoice(entry.new_choice, row.question_type, row.options).join(', ');
                      return (
                        <div key={entry.id} className="rounded-lg bg-white p-2 text-xs text-slate-700 ring-1 ring-slate-200">
                          <p className="font-semibold">
                            {entry.action === 'cast' ? 'Vote Cast' : 'Vote Changed'} - {new Date(entry.created_at).toLocaleString()}
                          </p>
                          <p>From: {prevText}</p>
                          <p>To: {nextText}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <VoteReceipt receiptHash={row.receipt_hash} />
            </article>
          );
        })}
      </div>
    </section>
  );
}