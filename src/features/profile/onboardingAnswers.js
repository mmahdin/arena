import { AGE_RANGES, QUESTIONS } from '../../data.js';

// Submit only explicit selections from the current onboarding flow.
// Removed identity, faith, neurodivergence, voice and privacy choices are never sent.
const CONTEXT_QUESTIONS = [
  'therapist', 'concerns', 'focus', 'feelings', 'relationships',
  'interests', 'strengths', 'barriers', 'recharge',
];

export function buildOnboardingAnswers(answers = {}) {
  const result = {};
  if (AGE_RANGES.includes(answers.age)) result.age = answers.age;
  if (Number.isInteger(answers.mood) && answers.mood >= 0 && answers.mood <= 4) result.mood = answers.mood;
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
