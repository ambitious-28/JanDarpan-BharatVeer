import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { moderatorClient } from '../../api/moderatorClient';
import type { PollQuestionType, PollScopeType, PollVisibility } from '../../types';

function localToIso(localDateTime: string) {
  return new Date(localDateTime).toISOString();
}

export function PollCreatePage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questionType, setQuestionType] = useState<PollQuestionType>('yes_no');
  const [optionsText, setOptionsText] = useState('');
  const [scopeType, setScopeType] = useState<PollScopeType>('all_delhi');
  const [scopeIdsText, setScopeIdsText] = useState('');
  const [resultsVisibility, setResultsVisibility] = useState<PollVisibility>('after_vote');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const optionsPayload = useMemo(() => {
    if (questionType === 'yes_no') return null;
    if (questionType === 'rating') {
      return { min: 1, max: 5, labels: { '1': 'Poor', '5': 'Excellent' } };
    }
    return optionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text, index) => ({ id: `opt_${index + 1}`, text }));
  }, [optionsText, questionType]);

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      const created = await moderatorClient.createPoll({
        title,
        description,
        question_type: questionType,
        options: optionsPayload,
        scope_type: scopeType,
        scope_constituency_ids:
          scopeType === 'constituencies'
            ? scopeIdsText
                .split(',')
                .map((item) => Number(item.trim()))
                .filter((num) => Number.isFinite(num))
            : undefined,
        results_visibility: resultsVisibility,
        starts_at: localToIso(startsAt),
        ends_at: localToIso(endsAt),
      });
      navigate(`/moderator/polls/${created.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create poll');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Create Poll</h1>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Poll title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block text-slate-700">Question Type</span>
              <select value={questionType} onChange={(e) => setQuestionType(e.target.value as PollQuestionType)} className="w-full rounded-lg border border-slate-300 px-2 py-2">
                <option value="yes_no">yes_no</option>
                <option value="single_mcq">single_mcq</option>
                <option value="multi_mcq">multi_mcq</option>
                <option value="rating">rating</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-slate-700">Scope</span>
              <select value={scopeType} onChange={(e) => setScopeType(e.target.value as PollScopeType)} className="w-full rounded-lg border border-slate-300 px-2 py-2">
                <option value="all_delhi">all_delhi</option>
                <option value="constituencies">constituencies</option>
                <option value="all_india">all_india</option>
              </select>
            </label>
          </div>

          {questionType === 'single_mcq' || questionType === 'multi_mcq' ? (
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="One option per line"
              rows={4}
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
            />
          ) : null}

          {scopeType === 'constituencies' ? (
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Constituency IDs (comma-separated)"
              value={scopeIdsText}
              onChange={(e) => setScopeIdsText(e.target.value)}
            />
          ) : null}

          <label className="text-sm">
            <span className="mb-1 block text-slate-700">Results Visibility</span>
            <select value={resultsVisibility} onChange={(e) => setResultsVisibility(e.target.value as PollVisibility)} className="w-full rounded-lg border border-slate-300 px-2 py-2">
              <option value="live">live</option>
              <option value="after_vote">after_vote</option>
              <option value="after_close">after_close</option>
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block text-slate-700">Starts At</span>
              <input type="datetime-local" className="w-full rounded-lg border border-slate-300 px-2 py-2" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-slate-700">Ends At</span>
              <input type="datetime-local" className="w-full rounded-lg border border-slate-300 px-2 py-2" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </label>
          </div>

          <button onClick={submit} disabled={loading} className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            Create Poll
          </button>
          {error ? <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
        </div>
      </div>
    </section>
  );
}
