import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { moderatorClient } from '../../api/moderatorClient';
import { PollDemographicsBreakdown } from '../../components/PollDemographicsBreakdown';
import { PollResultsChart } from '../../components/PollResultsChart';
import { PollTimer } from '../../components/PollTimer';
import type { Poll } from '../../types';

function isoToLocal(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localToIso(value: string) {
  return new Date(value).toISOString();
}

export function PollManagePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await moderatorClient.getOwnPoll(id);
      setPoll(data);
      setTitle(data.title);
      setDescription(data.description || '');
      setEndsAt(isoToLocal(data.ends_at));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load poll');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const update = async () => {
    setSaving(true);
    setError('');
    try {
      await moderatorClient.updatePoll(id, {
        title,
        description,
        ends_at: localToIso(endsAt),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update poll');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    setError('');
    try {
      await moderatorClient.deletePoll(id);
      navigate('/moderator', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete poll');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <section className="mx-auto w-full max-w-4xl px-4 py-6 text-sm text-slate-600">Loading poll...</section>;
  }

  if (!poll) {
    return <section className="mx-auto w-full max-w-4xl px-4 py-6 text-sm text-rose-700">{error || 'Poll not found'}</section>;
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/moderator" className="text-sm font-medium text-blue-700">
        ← Back to moderator dashboard
      </Link>
      <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-slate-900">Manage Poll</h1>
        <PollTimer startsAt={poll.starts_at} endsAt={poll.ends_at} />
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <label className="block text-sm">
            <span className="mb-1 block text-slate-700">Ends At</span>
            <input type="datetime-local" className="w-full rounded-lg border border-slate-300 px-3 py-2" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button onClick={update} disabled={saving} className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              Save Changes
            </button>
            <button onClick={remove} disabled={saving} className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              Delete Poll
            </button>
          </div>
          {error ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        </div>
      </div>

      {poll.results ? (
        <div className="mt-4 space-y-4">
          <PollResultsChart results={poll.results} />
          <PollDemographicsBreakdown results={poll.results} />
        </div>
      ) : null}
    </section>
  );
}
