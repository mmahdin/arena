import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/estedad';
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/noto-naskh-arabic';
import MainScreen from '../../src/screens/Main.jsx';
import { applyDocumentTheme } from '../../src/features/appearance/theme.js';
import { buildAlternatives, mockServerKeeps, NORMAL_REPLIES, USER_PROMPTS } from './scenarios';
import '../../src/styles.css';
import './demo.css';

// Synthetic-only state. No account, API calls, storage or real model execution.
const id = () => crypto.randomUUID();
const msg = (role, content) => ({ id: id(), role, content, createdAt: new Date().toISOString() });
const params = new URLSearchParams(location.search);
const makeThread = () => ({ id: id(), messages: [], comparison: null, turns: 0 });
const initial = makeThread();
const other = makeThread();
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function Demo() {
  const [theme, setTheme] = useState(params.get('theme') === 'dark' ? 'dark' : 'light');
  const [threads, setThreads] = useState({ [initial.id]: initial, [other.id]: other });
  const [active, setActive] = useState(initial.id);
  const [mode, setMode] = useState('auto');
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState({});
  const [events, setEvents] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [sending, setSending] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [pendingTurn, setPendingTurn] = useState(null);
  const [notice, setNotice] = useState('');
  const [introId, setIntroId] = useState(null);
  const [view, setView] = useState('chat');
  const busy = useRef(false);
  const current = useRef(threads); current.current = threads;
  const resolutionLock = useRef(new Set());
  const thread = threads[active];
  const update = (threadId, fn) => setThreads(prev => ({ ...prev, [threadId]: fn(prev[threadId]) }));
  const log = (event) => setEvents(prev => [event, ...prev].slice(0, 40));
  useEffect(() => applyDocumentTheme(theme), [theme]);

  const resolve = (comparisonId, alternativeId, explicit, animate = true) => {
    const pair = current.current[active].comparison;
    if (!pair || pair.id !== comparisonId || resolutionLock.current.has(pair.id)) return false;
    const alternative = pair.alternatives.find(a => a.id === alternativeId);
    if (!alternative) return false;
    resolutionLock.current.add(pair.id);
    log({ event: explicit ? 'preference' : 'automatic_resolution', comparisonId, alternativeId });
    if (animate) {
      update(active, t => ({ ...t, comparison: { ...pair, resolving: { alternativeId, mode: explicit ? 'chosen' : 'settled' } } }));
    } else {
      update(active, t => ({ ...t, comparison: null, messages: [...t.messages, msg('assistant', alternative.content)] }));
    }
    return true;
  };
  const finalize = (comparisonId) => {
    const pair = current.current[active].comparison;
    if (!pair || pair.id !== comparisonId || !pair.resolving) return;
    const alternative = pair.alternatives.find(a => a.id === pair.resolving.alternativeId);
    if (!alternative) return;
    update(active, t => t.comparison?.id === comparisonId ? { ...t, comparison: null, messages: [...t.messages, msg('assistant', alternative.content)] } : t);
  };
  const send = async (text, forcedMode = mode) => {
    if (busy.current || !text.trim()) return;
    const threadId = active;
    const previous = current.current[threadId];
    // Sending without selecting is NOT a vote. Finish an already accepted explicit
    // selection if its animation has not completed; otherwise resolve automatically.
    if (previous.comparison?.resolving) finalize(previous.comparison.id);
    else if (previous.comparison) resolve(previous.comparison.id, mockServerKeeps(previous.comparison), false, false);
    busy.current = true;
    const number = previous.turns + 1;
    const scenario = forcedMode === 'auto' ? (number % 2 ? 'normal' : ['mixed', 'short', 'long'][(number / 2 - 1) % 3]) : forcedMode;
    setDraft(''); setSending(true); setStreamText(''); setPendingTurn({ text });
    try {
      await wait(450);
      if (scenario === 'normal') {
        const answer = NORMAL_REPLIES[(number - 1) % NORMAL_REPLIES.length];
        const words = answer.match(/\S+\s*/g) || [answer];
        for (let i = 3; i < words.length + 3; i += 3) {
          setStreamText(words.slice(0, i).join('')); await wait(38);
        }
        update(threadId, t => ({ ...t, turns: number, messages: [...t.messages, msg('user', text), msg('assistant', answer)] }));
      } else {
        const comparisonId = id();
        setIntroId(comparisonId);
        update(threadId, t => ({ ...t, turns: number, messages: [...t.messages, msg('user', text)], comparison: { id: comparisonId, alternatives: buildAlternatives(comparisonId, scenario) } }));
      }
    } finally { setStreamText(''); setPendingTurn(null); setSending(false); busy.current = false; }
  };
  const switchThread = (threadId) => {
    if (busy.current || !current.current[threadId]) return false;
    if (current.current[active].comparison?.resolving) finalize(current.current[active].comparison.id);
    setIntroId(null); setActive(threadId); setDraft(''); setView('chat'); return true;
  };
  const onFeedbackChange = (messageId, next) => {
    setFeedback(prev => ({ ...prev, [messageId]: next }));
    log({ event: 'feedback', messageId, ...next });
  };
  const navigate = (route) => {
    if (busy.current) return;
    if (thread.comparison?.resolving) finalize(thread.comparison.id);
    setIntroId(null); setView(route === 'chat' ? 'chat' : 'away');
  };
  const setNew = () => {
    if (busy.current) return false;
    if (thread.comparison?.resolving) finalize(thread.comparison.id);
    const next = makeThread(); setThreads(p => ({ ...p, [next.id]: next })); setActive(next.id); setDraft(''); setIntroId(null); return true;
  };
  const engagement = { feedbackById: feedback, onFeedbackChange, comparison: thread.comparison,
    comparisonIntro: thread.comparison?.id === introId,
    onSelect: (cid, aid) => resolve(cid, aid, true),
    onResolved: finalize };
  const conversations = Object.values(threads).map((t, i) => ({ id: t.id, title: `گفت‌وگو ${i + 1}`, updatedAt: new Date().toISOString() }));
  return <div className="eng-demo" dir="rtl">
    <div className="eng-demo-toolbar" aria-label="کنترل‌های دموی محلی">
      <span>دموی محلی · بدون بک‌اند</span>
      <button onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? 'روشن' : 'تیره'}</button>
      <select aria-label="سناریوی پاسخ" value={mode} onChange={e => setMode(e.target.value)}>
        <option value="auto">خودکار</option><option value="normal">پاسخ عادی</option><option value="short">دو پاسخ کوتاه</option><option value="long">دو پاسخ بلند</option><option value="mixed">کوتاه و بلند</option>
      </select>
      <button disabled={sending || view !== 'chat'} onClick={() => send(USER_PROMPTS[mode === 'auto' ? 'normal' : mode])}>ارسال نمونه</button>
      <button disabled={sending} onClick={() => view === 'chat' ? navigate('away') : setView('chat')}>{view === 'chat' ? 'خروج موقت' : 'بازگشت به چت'}</button>
      <details className="eng-demo-log"><summary>رویدادها ({events.length})</summary><pre dir="ltr">{JSON.stringify(events, null, 2)}</pre></details>
    </div>
    <div className="app-shell" data-theme={theme} data-screen-surface={theme} dir="rtl">
      <main className="screen-transition">
        {view === 'chat' ? <MainScreen key={active} route="chat" navigate={navigate} messages={thread.messages} sending={sending}
          pendingTurn={pendingTurn} streamText={streamText} chatLoading={false} chatDraft={draft} onDraftChange={setDraft}
          conversationId={active} activeConversation={conversations.find(t => t.id === active)} conversations={conversations} historyPhase="ready"
          onSendMessage={send} onNewConversation={setNew} onOpenConversation={switchThread} notify={setNotice}
          bookmarks={bookmarks} bookmarkPhase="ready" onToggleBookmark={async message => { setBookmarks(p => p.some(m => m.id === message.id) ? p.filter(m => m.id !== message.id) : [...p, message]); return true; }}
          engagement={engagement} /> : <div className="eng-demo-away"><button onClick={() => setView('chat')}>بازگشت به گفت‌وگو</button></div>}
      </main>
      {notice && <button className="toast" onClick={() => setNotice('')}>{notice}</button>}
    </div>
  </div>;
}
if (!import.meta.env.DEV) throw new Error('Demo is development-only.');
createRoot(document.getElementById('root')).render(<Demo />);
