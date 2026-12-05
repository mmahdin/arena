import { ApiError, openResponse } from './http.js';

// The server allows 65,536 UTF-16 units per reply. Comparison events carry
// two replies. Leave room for escaped JSON, metadata and framing, but never buffer
// an unbounded line or event. No browser storage or logging of chat content.
const MAX_EVENT_CHARS = 1024 * 1024;
const invalid = () => new ApiError(0, 'INVALID_RESPONSE');

/** Read a POST SSE stream until its terminal event. No reconnect or replay. */
export async function requestSSE(path, { body, signal, onEvent }) {
  const response = await openResponse(path, { method: 'POST', body, signal, accept: 'text/event-stream' });
  if (!/^text\/event-stream(?:\s*;|\s*$)/i.test(response.headers.get('content-type') || '') || !response.body) {
    void response.body?.cancel().catch(() => {});
    throw invalid();
  }
  const reader = response.body.getReader();
  const cancelReader = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', cancelReader, { once: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let buffer = '';
  let event = '';
  let data = [];
  let dataSize = 0;
  let terminal;

  function lineReceived(line) {
    if (!line) {
      if (!data.length) { event = ''; return; }
      let value;
      try { value = JSON.parse(data.join('\n')); } catch { throw invalid(); }
      const name = event || 'message';
      event = '';
      data = [];
      dataSize = 0;
      signal?.throwIfAborted();
      // Feature adapter decides whether a frame is valid and terminal.
      const result = onEvent(name, value);
      if (result !== undefined) terminal = result;
      return;
    }
    if (line.startsWith(':')) return;
    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    let value = colon < 0 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    if (field === 'data') {
      dataSize += value.length + 1;
      if (dataSize > MAX_EVENT_CHARS) throw invalid();
      data.push(value);
    }
    // id/retry and unknown fields have no effect: this is a finite POST, not
    // EventSource's reconnecting GET protocol.
  }

  function consume(text, eof = false) {
    buffer += text;
    let start = 0;
    for (let i = 0; i < buffer.length; i++) {
      const ch = buffer[i];
      if (ch !== '\n' && ch !== '\r') continue;
      // CRLF itself can be split between network reads.
      if (ch === '\r' && i === buffer.length - 1 && !eof) break;
      if (i - start > MAX_EVENT_CHARS) throw invalid();
      lineReceived(buffer.slice(start, i));
      if (ch === '\r' && buffer[i + 1] === '\n') i++;
      start = i + 1;
      if (terminal !== undefined) break;
    }
    buffer = buffer.slice(start);
    if (terminal === undefined && buffer.length > MAX_EVENT_CHARS) throw invalid();
  }

  try {
    while (terminal === undefined) {
      signal?.throwIfAborted();
      let chunk;
      try { chunk = await reader.read(); } catch (error) {
        if (error?.name === 'AbortError' || signal?.aborted) throw error;
        throw new ApiError(0, 'STREAM_INTERRUPTED');
      }
      signal?.throwIfAborted();
      let text;
      try { text = decoder.decode(chunk.value, { stream: !chunk.done }); } catch { throw invalid(); }
      consume(text, chunk.done);
      if (chunk.done) break;
    }
    // A disconnected or truncated stream must never count as a completed turn.
    if (terminal === undefined) throw new ApiError(0, 'STREAM_INTERRUPTED');
    return terminal;
  } finally {
    // Free the network reader on success, malformed input, cancellation or error.
    // Do not wait for the server to close the socket after a terminal event.
    signal?.removeEventListener('abort', cancelReader);
    cancelReader();
    reader.releaseLock();
  }
}
