// Decides how loudly the feedback actions announce themselves when a response completes.
// The goal is to be noticed without becoming a ritual:
//   'full' → ring pulse, icon lift and the «چطور بود؟» hint (first response, then every 5th)
//   'soft' → only a gentle ring pulse and icon lift
// The counter lives in memory for the page session. A response that already has feedback never cues.
const FULL_EVERY = 5;
let completedResponses = 0;

export function nextCueLevel() {
  const index = completedResponses;
  completedResponses += 1;
  return index % FULL_EVERY === 0 ? 'full' : 'soft';
}

export function resetCuePolicy() {
  completedResponses = 0;
}
