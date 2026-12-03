import { AGE_RANGES, QUESTIONS } from '../../data.js';

// Only age and optional therapy history remain in onboarding context.
// Retired answers in stale drafts must never be resubmitted.
const CONTEXT_QUESTIONS = ['therapist'];

export function buildOnboardingAnswers(answers = {}) {
  const result = {};
  if (AGE_RANGES.includes(answers.age)) result.age = answers.age;
  for (const key of CONTEXT_QUESTIONS) {
    const question = QUESTIONS[key];
    const value = answers[key];
    if (question.type === 'single') {
      if (question.options.includes(value) && value !== 'ترجیح می‌دم نگم') result[key] = value;
    } else if (Array.isArray(value)) {
      const selected = [...new Set(value.filter(item => question.options.includes(item)))].slice(0, question.limit ?? 8);
      if (selected.length) result[key] = selected;
    }
  }
  return result;
}
