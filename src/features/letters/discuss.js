// Only legacy stored messages need marker decoding. New sends use typed letterId.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MARKER = '\n\n[[HAMRAH_LETTER_CONTEXT_V1]]\n';
const END = '\n[[/HAMRAH_LETTER_CONTEXT_V1]]';
export function isLetterReference(letter) {
  return Boolean(letter && typeof letter.id === 'string' && UUID.test(letter.id) && typeof letter.title === 'string' && letter.title.trim() && [...letter.title].length <= 160);
}

/** Render the original user's words and a short reply chip, not the long context. */
export function parseLetterReplyMessage(content) {
  if (typeof content !== 'string') return { text: '', reference: null };
  const start = content.lastIndexOf(MARKER);
  if (start < 1 || !content.endsWith(END)) return { text: content, reference: null };
  const context = content.slice(start + MARKER.length, -END.length);
  const match = context.match(/(?:^|\n)عنوان: ([^\n]+)\nمتن نامه:\n/);
  if (!match) return { text: content, reference: null };
  return { text: content.slice(0, start), reference: { title: match[1] } };
}
