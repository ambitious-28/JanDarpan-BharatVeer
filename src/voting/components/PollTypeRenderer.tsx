import type { Poll, VoteChoice } from '../types';

type PollTypeRendererProps = {
  poll: Poll;
  value: VoteChoice | null;
  onChange: (choice: VoteChoice) => void;
  disabled?: boolean;
};

export function PollTypeRenderer({ poll, value, onChange, disabled = false }: PollTypeRendererProps) {
  if (poll.question_type === 'yes_no') {
    const selected = value && 'selected' in value && typeof value.selected === 'string' ? value.selected : '';
    return (
      <div className="grid grid-cols-2 gap-3">
        {['yes', 'no'].map((choice) => (
          <button
            key={choice}
            type="button"
            onClick={() => onChange({ selected: choice as 'yes' | 'no' })}
            disabled={disabled}
            className={[
              'rounded-xl border px-4 py-3 text-sm font-semibold transition',
              selected === choice ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700',
              disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-blue-400',
            ].join(' ')}
          >
            {choice.toUpperCase()}
          </button>
        ))}
      </div>
    );
  }

  if (poll.question_type === 'single_mcq') {
    const selected = value && 'selected' in value && typeof value.selected === 'string' ? value.selected : '';
    const options = Array.isArray(poll.options) ? poll.options : [];
    return (
      <div className="space-y-2">
        {options.map((option) => (
          <label key={option.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
            <input
              type="radio"
              checked={selected === option.id}
              onChange={() => onChange({ selected: option.id })}
              disabled={disabled}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </div>
    );
  }

  if (poll.question_type === 'multi_mcq') {
    const selected = value && 'selected' in value && Array.isArray(value.selected) ? value.selected : [];
    const options = Array.isArray(poll.options) ? poll.options : [];
    return (
      <div className="space-y-2">
        {options.map((option) => (
          <label key={option.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">
            <input
              type="checkbox"
              checked={selected.includes(option.id)}
              onChange={(event) => {
                if (event.target.checked) {
                  onChange({ selected: [...selected, option.id] });
                } else {
                  onChange({ selected: selected.filter((id) => id !== option.id) });
                }
              }}
              disabled={disabled}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </div>
    );
  }

  const ratingOptions = !Array.isArray(poll.options) && poll.options ? poll.options : { min: 1, max: 5 };
  const current = value && 'rating' in value ? Number(value.rating) : null;
  const values = Array.from({ length: ratingOptions.max - ratingOptions.min + 1 }, (_, i) => ratingOptions.min + i);

  return (
    <div className="grid grid-cols-5 gap-2">
      {values.map((rating) => (
        <button
          key={rating}
          type="button"
          onClick={() => onChange({ rating })}
          disabled={disabled}
          className={[
            'rounded-lg border px-3 py-2 text-sm font-semibold',
            current === rating ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700',
            disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-blue-400',
          ].join(' ')}
        >
          {rating}
        </button>
      ))}
    </div>
  );
}
