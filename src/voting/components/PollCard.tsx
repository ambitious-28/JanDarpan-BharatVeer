import { Link } from 'react-router-dom';
import { PollTimer } from './PollTimer';
import { ScopeBadge } from './ScopeBadge';
import type { Poll } from '../types';

export function PollCard({ poll }: { poll: Poll }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="mb-2 flex items-center justify-between gap-2">
        <ScopeBadge scopeType={poll.scope_type} />
        <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
          {poll.computed_status || poll.status}
        </span>
      </div>

      <h3 className="text-lg font-semibold text-slate-900">{poll.title}</h3>
      {poll.description ? <p className="mt-1 text-sm text-slate-600">{poll.description}</p> : null}

      <div className="mt-3">
        <PollTimer startsAt={poll.starts_at} endsAt={poll.ends_at} />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-slate-500">Visibility: {poll.results_visibility}</span>
        <Link
          to={`/polls/${poll.id}`}
          className="rounded-lg bg-[var(--gov-navy)] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0f3e77]"
        >
          Open Poll
        </Link>
      </div>
    </article>
  );
}
