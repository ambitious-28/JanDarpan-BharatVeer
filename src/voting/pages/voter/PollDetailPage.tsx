import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { votingClient } from '../../api/votingClient';
import { PollDemographicsBreakdown } from '../../components/PollDemographicsBreakdown';
import { PollResultsChart } from '../../components/PollResultsChart';
import { PollTimer } from '../../components/PollTimer';
import { PollTypeRenderer } from '../../components/PollTypeRenderer';
import { ScopeBadge } from '../../components/ScopeBadge';
import { VoteReceipt } from '../../components/VoteReceipt';
import { useVoterSessionContext } from '../../contexts/VoterSessionContext';
import { formatVoteChoice } from '../../lib/choice';
import type { Poll, VoteChoice } from '../../types';

export function PollDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const session = useVoterSessionContext();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [choice, setChoice] = useState<VoteChoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptHash, setReceiptHash] = useState('');

  const loadPoll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await votingClient.getPoll(id);
      setPoll(data);
      if (data.myVote) {
        setChoice(data.myVote.choice);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load poll');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPoll();
  }, [loadPoll]);

  useEffect(() => {
    if (!poll || poll.results_visibility !== 'live') return undefined;
    const timer = window.setInterval(() => {
      loadPoll();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [loadPoll, poll]);

  const isOpen = useMemo(() => {
    if (!poll) return false;
    return (poll.computed_status || poll.status) === 'active';
  }, [poll]);

  const currentVoteText = useMemo(() => {
    if (!poll?.myVote) return [];
    return formatVoteChoice(poll.myVote.choice, poll.question_type, poll.options);
  }, [poll]);

  const submitVote = async () => {
    if (!poll || !choice) {
      setError('Please select a choice before submitting.');
      return;
    }
    if (!session.isAuthenticated) {
      navigate(`/polls/verify?next=${encodeURIComponent(`/polls/${poll.id}`)}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const response = poll.myVote
        ? await votingClient.changeVote(poll.id, choice)
        : await votingClient.castVote(poll.id, choice);
      setReceiptHash(response.receiptHash);
      await loadPoll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit vote');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <section className="mx-auto w-full max-w-4xl px-4 py-6 text-sm text-slate-600">Loading poll...</section>;
  }

  if (error && !poll) {
    return <section className="mx-auto w-full max-w-4xl px-4 py-6 text-sm text-rose-700">{error}</section>;
  }

  if (!poll) {
    return <section className="mx-auto w-full max-w-4xl px-4 py-6 text-sm text-slate-600">Poll not found.</section>;
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/polls" className="text-sm font-medium text-blue-700 hover:text-blue-900">
        {'<- Back to polls'}
      </Link>

      <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ScopeBadge scopeType={poll.scope_type} />
          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
            {poll.computed_status || poll.status}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{poll.title}</h1>
        {poll.description ? <p className="mt-2 text-sm text-slate-600">{poll.description}</p> : null}
        <div className="mt-3">
          <PollTimer startsAt={poll.starts_at} endsAt={poll.ends_at} />
        </div>

        <div className="mt-5">
          <PollTypeRenderer poll={poll} value={choice} onChange={setChoice} disabled={!isOpen || saving} />
        </div>

        {poll.myVote ? (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Your Current Recorded Vote</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {currentVoteText.map((item) => (
                <span key={item} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-800 ring-1 ring-blue-200">
                  {item}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            onClick={submitVote}
            disabled={!isOpen || saving}
            className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {poll.myVote ? 'Change Vote' : 'Cast Vote'}
          </button>
          {!session.isAuthenticated ? (
            <span className="text-xs text-slate-500">Verify Aadhaar before submitting.</span>
          ) : null}
        </div>

        {error ? <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        {receiptHash ? <div className="mt-3"><VoteReceipt receiptHash={receiptHash} /></div> : null}
      </div>

      {poll.canShowResults && poll.results ? (
        <div className="mt-4 space-y-4">
          <PollResultsChart results={poll.results} />
          <PollDemographicsBreakdown results={poll.results} />
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Results are currently hidden based on this poll&apos;s visibility setting.
        </div>
      )}
    </section>
  );
}