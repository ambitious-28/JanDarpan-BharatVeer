import type { PollOptions, PollQuestionType, VoteChoice } from '../types';

function getOptionText(optionId: string, options: PollOptions): string {
  if (!Array.isArray(options)) return optionId;
  const found = options.find((option) => option.id === optionId);
  return found?.text || optionId;
}

export function formatVoteChoice(
  choice: VoteChoice,
  questionType: PollQuestionType,
  options: PollOptions,
): string[] {
  if (questionType === 'yes_no') {
    if ('selected' in choice && typeof choice.selected === 'string') {
      return [choice.selected.toLowerCase() === 'yes' ? 'Yes' : 'No'];
    }
    return ['Unknown'];
  }

  if (questionType === 'single_mcq') {
    if ('selected' in choice && typeof choice.selected === 'string') {
      return [getOptionText(choice.selected, options)];
    }
    return ['Unknown'];
  }

  if (questionType === 'multi_mcq') {
    if ('selected' in choice && Array.isArray(choice.selected)) {
      return choice.selected.map((item) => getOptionText(item, options));
    }
    return ['Unknown'];
  }

  if ('rating' in choice && typeof choice.rating === 'number') {
    if (!Array.isArray(options) && options) {
      const label = options.labels?.[String(choice.rating)];
      if (label) return [`${choice.rating}/${options.max} (${label})`];
      return [`${choice.rating}/${options.max}`];
    }
    return [String(choice.rating)];
  }

  return ['Unknown'];
}
