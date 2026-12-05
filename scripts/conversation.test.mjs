import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createConversationStore } from '../src/features/conversation/store.js';
import { conversationApi } from '../src/features/conversation/api.js';
import { ApiError } from '../src/core/api/http.js';

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const T = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const entry = { id: C, title: 'گفتگوی آزمایشی', createdAt: '2026-11-02T10:00:00Z', updatedAt: '2026-11-02T10:00:00Z' };
const pair = [{ id: A, role: 'user', content: 'پیام ساختگی', createdAt: entry.createdAt }, { id: B, role: 'assistant', content: 'پاسخ تستی', createdAt: entry.updatedAt }];
const completed = { turnId: T, userMessageId: A, assistantMessageId: B, status: 'completed', degraded: false, text: pair[1].content };
function fixture(overrides = {}) {
  const calls = [];
  let stored = [];
  return {
    calls,
    async list() { calls.push('list'); return stored.length ? [entry] : []; },
    async create() { calls.push('create'); return entry; },
    async messages(id) { calls.push(['messages', id]); return stored; },
    async turn(id, turnId, text) { calls.push(['turn', id, turnId, text]); stored = pair; return completed; },
    async turnStatus() { throw new ApiError(404, 'RESOURCE_NOT_FOUND'); },
    async remove(id) { calls.push(['remove', id]); stored = []; },
    ...overrides,
  };
}

test('first send creates a conversation, stores a real pair and lists history', async () => {
  const api = fixture(); const store = createConversationStore(api, {newId: () => T});
  store.activate(A);
  assert.equal(store.startNew(), true);
  assert.equal(await store.send('  پیام ساختگی  '), true);
  assert.equal(store.getState().conversationId, C);
  assert.deepEqual(store.getState().messages, pair);
  assert.equal(store.getState().pending, null);
  assert.ok(api.calls.some((call) => Array.isArray(call) && call[2] === T && call[3] === 'پیام ساختگی'));
  await store.list();
  assert.equal(store.getState().conversations.length, 1);
  assert.equal(await store.open(C), true);
  assert.deepEqual(store.getState().messages, pair);
});

test('provider failure requeues the persisted turn and streams the exact original request on retry', async () => {
  let fail = true;
  const api = fixture({
    async turn(id, turnId, text, signal, onDelta) {
      api.calls.push(['turn', id, turnId, text]);
      if (fail) throw new ApiError(503, 'AI_CORE_UNAVAILABLE');
      onDelta('پاسخ موقت'); return completed;
    },
    async turnStatus(id, turnId) { api.calls.push(['status', id, turnId]); return { turnId, status: 'failed' }; },
    async retryTurn(id, turnId) { api.calls.push(['retry', id, turnId]); return { turnId, status: 'queued' }; },
    async recoverTurn() { assert.fail('must not dispatch an unrelated turn'); },
    async messages() { return pair; },
  });
  const store = createConversationStore(api,{newId:()=>T}); store.activate(A);
  assert.equal(await store.send('پیام ساختگی'), false);
  assert.equal(store.getState().messages.length, 0);
  assert.equal(store.getState().pending.clientTurnId, T);
  assert.equal(store.getState().messageError, 'AI_CORE_UNAVAILABLE');
  assert.equal(await store.send('پیام دوم'), false);
  fail = false;
  assert.equal(await store.retry(), true);
  assert.equal(store.getState().pending, null);
  assert.equal(store.getState().messages.length, 2);
  assert.deepEqual(api.calls.slice(0, 5), ['create', ['turn', C, T, 'پیام ساختگی'], ['status', C, T], ['retry', C, T], ['turn', C, T, 'پیام ساختگی']]);
});

test('lost response reconciles a completed server turn without resending it', async () => {
  let tries = 0;
  const api = fixture({
    async turn() { tries++; throw new ApiError(0,'NETWORK_ERROR'); },
    async turnStatus() { return completed; },
    async messages() { return pair; },
  });
  const store = createConversationStore(api,{newId:()=>T}); store.activate(A);
  assert.equal(await store.send('پیام ساختگی'),true);
  assert.equal(store.getState().messages.length,2);
  assert.equal(store.getState().pending,null);
  assert.equal(tries,1);
});

test('missing turn after network failure replays the original ID and text', async () => {
  const attempts = [];
  const api = fixture({
    async turn(id, turnId, text) {
      attempts.push([id, turnId, text]);
      if (attempts.length === 1) throw new ApiError(0, 'NETWORK_ERROR');
      return completed;
    },
    async messages() { return pair; },
  });
  const store = createConversationStore(api, { newId: () => T });
  store.activate(A);
  assert.equal(await store.send('پیام ساختگی'), false);
  assert.equal(await store.retry(), true);
  assert.deepEqual(attempts, [[C, T, 'پیام ساختگی'], [C, T, 'پیام ساختگی']]);
});

test('a queued turn stays pending without dispatching user-wide recovery', async () => {
  const api = fixture({
    async turn() { return { turnId: T, status: 'queued' }; },
    async turnStatus() { return { turnId: T, status: 'queued' }; },
    async recoverTurn() { assert.fail('must not dispatch an unrelated turn'); },
    async messages() { assert.fail('must wait for the requested turn'); },
  });
  const store = createConversationStore(api, { newId: () => T });
  store.activate(A);
  assert.equal(await store.send('پیام ساختگی'), false);
  assert.equal(await store.retry(), false);
  assert.equal(store.getState().messageError, 'TURN_ALREADY_PROCESSING');
  assert.equal(store.getState().pending.clientTurnId, T);
});

test('switching user aborts stale messages and prevents cross-user history',async()=>{
  let finish;
  const old=new Promise((resolve)=>{finish=resolve;});
  const api=fixture({async messages(){await old;return pair;},async list(){return [entry];}});
  const store=createConversationStore(api);store.activate(A);
  const opening=store.open(C);
  store.activate(B);
  finish();await opening;
  assert.equal(store.getState().userId,B);
  assert.equal(store.getState().conversationId,null);
  assert.deepEqual(store.getState().messages,[]);
  assert.deepEqual(store.getState().conversations,[]);
});

test('logout during in-flight turn drops old completion and no stale messages survive',async()=>{
  let finish;
  const old=new Promise((resolve)=>{finish=resolve;});
  const api=fixture({async turn(){await old;}, async messages(){return pair;}});
  const store=createConversationStore(api,{newId:()=>T});store.activate(A);
  const send=store.send('پیام ساختگی');
  await new Promise((resolve)=>setImmediate(resolve));
  store.reset();finish();await send;
  assert.equal(store.getState().userId,null);
  assert.equal(store.getState().messages.length,0);
  assert.equal(store.getState().pending,null);
});

test('401 invalidates scoped state and requests a session refresh',async()=>{
  let calls=0;
  const store=createConversationStore(fixture({async list(){throw new ApiError(401,'SESSION_INVALID');}}),{onUnauthorized:()=>calls++});
  store.activate(A);await store.list();
  assert.equal(store.getState().userId,null);assert.equal(calls,1);
});

test('deletion and 404 are safe; no foreign conversation content is displayed',async()=>{
  const api=fixture({async messages(){throw new ApiError(404,'RESOURCE_NOT_FOUND');}});
  const store=createConversationStore(api);store.activate(A);
  assert.equal(await store.open(C),false);
  assert.equal(store.getState().messageError,'RESOURCE_NOT_FOUND');
  await store.list();
  assert.equal(await store.remove(C),true);
  assert.deepEqual(store.getState().conversations,[]);
});

test('conversation HTTP client uses same-origin, cookies and exact SSE request contract',async()=>{
  const old=globalThis.fetch; const seen=[];
  try {
    globalThis.fetch=async(path,opts)=>{
      seen.push({path,...opts});
      if(path.endsWith('/turns/stream'))return new Response(`event: done\ndata: ${JSON.stringify(completed)}\n\n`,{status:200,headers:{'Content-Type':'text/event-stream; charset=utf-8'}});
      if(opts.method==='DELETE')return new Response(null,{status:204});
      if(opts.method==='POST')return new Response(JSON.stringify(entry),{status:201});
      return new Response(JSON.stringify({items:[]}),{status:200});
    };
    await conversationApi.list();await conversationApi.create();await conversationApi.messages(C);
    await conversationApi.turn(C,T,'پیام ساختگی');await conversationApi.remove(C);
    assert.deepEqual(seen.map((x)=>x.path),['/api/v1/conversations','/api/v1/conversations',`/api/v1/conversations/${C}/messages`,`/api/v1/conversations/${C}/turns/stream`,`/api/v1/conversations/${C}`]);
    assert.equal(seen.every(x=>x.credentials==='same-origin'),true);
    assert.deepEqual(JSON.parse(seen[3].body),{clientTurnId:T,message:'پیام ساختگی'});
    assert.equal(seen[3].headers.Accept,'text/event-stream');
    assert.equal(seen[3].headers['X-CSRF-Token'],'unit-test-only-csrf-token');
    await assert.rejects(conversationApi.messages('bad-id'),/Invalid conversation ID/);
  } finally {globalThis.fetch=old;}
});

test('already deleted active conversation clears messages and fences an outstanding open', async () => {
  let finish;
  const waiting = new Promise(resolve => { finish = resolve; });
  const store = createConversationStore(fixture({
    async messages() { await waiting; return pair; },
    async remove() { throw new ApiError(404, 'RESOURCE_NOT_FOUND'); },
  }));
  store.activate(A);
  const opening = store.open(C);
  await store.remove(C);
  finish(); await opening;
  assert.equal(store.getState().conversationId, null);
  assert.deepEqual(store.getState().messages, []);
});

test('real backend 404 is terminal for turn retry and normalized for the UI', async () => {
  let attempts = 0;
  const store = createConversationStore(fixture({ async turn() { attempts++; throw new ApiError(404, 'RESOURCE_NOT_FOUND'); } }), { newId: () => T });
  store.activate(A);
  await store.send('پیام ساختگی');
  assert.equal(store.getState().messageError, 'RESOURCE_NOT_FOUND');
  assert.equal(await store.retry(), false);
  assert.equal(attempts, 1);
  assert.equal(store.startNew(), true);
  assert.equal(store.getState().pending, null);
});


test('16000 Unicode message characters are accepted and 16001 are rejected before dispatch', async () => {
  for (const character of ['ی', '😀']) {
    const api = fixture(); const store = createConversationStore(api, {newId: () => T});
    store.activate(A);
    assert.equal(await store.send(character.repeat(16001)), false);
    assert.equal(api.calls.filter(call => Array.isArray(call) && call[0] === 'turn').length, 0);
    assert.equal(await store.send(character.repeat(16000)), true);
    const sent = api.calls.find(call => Array.isArray(call) && call[0] === 'turn');
    assert.equal([...sent[3]].length, 16000);
  }
});
