import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConversationStore } from '../src/features/conversation/store.js';
import { conversationApi } from '../src/features/conversation/api.js';
import { ApiError } from '../src/core/api/http.js';
import { activateTestBffSession, TEST_USER_ID as USER, TEST_USER_ID_2 as OTHER } from './test-auth-fixture.mjs';
import { clearUserBffSession } from '../src/core/api/browserAuthState.js';

const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CLIENT = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const TURN = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const U = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const A = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const O1 = '11111111-1111-4111-8111-111111111111';
const O2 = '22222222-2222-4222-8222-222222222222';
const NEXT = '33333333-3333-4333-8333-333333333333';
const stamp = '2026-12-03T00:00:00Z';
const userMessage = status => ({ id: U, role: 'user', content: 'پیام ساختگی', createdAt: stamp, clientTurnId: CLIENT, turnStatus: status });
const feedback = (value = null, reason = null) => ({ messageId: A, value, reason });
const assistant = f => ({ id: A, role: 'assistant', content: 'پاسخ دوم ساختگی', createdAt: stamp, feedback: f || feedback() });
const pair = () => ({ turnId: TURN, status: 'pending', selectedOptionId: null, userSelected: false,
  options: [{ optionId: O2, text: 'پاسخ دوم ساختگی' }, { optionId: O1, text: 'پاسخ اول ساختگی' }] });
const resolved = (explicit = true) => ({ ...pair(), status: 'resolved', selectedOptionId: O2, assistantMessageId: A, text: assistant().content, userSelected: explicit });
const pendingResult = () => ({ turnId: TURN, userMessageId: U, status: 'awaiting_selection', comparison: pair() });
const done = { turnId: TURN, userMessageId: U, assistantMessageId: A, status: 'completed', degraded: false, text: assistant().content };
const defer = () => { let resolve, reject; const promise = new Promise((a,b) => {resolve=a; reject=b;}); return {promise,resolve,reject}; };
const tick = () => new Promise(r => setImmediate(r));
function fixture(overrides = {}) {
  const calls = [];
  let history = [userMessage('completed'), assistant()];
  const api = {
    messages: async () => history,
    list: async () => [],
    comparison: async () => { calls.push('comparison'); return pair(); },
    selectComparison: async (id, client, option) => { calls.push(['select',id,client,option]); history=[userMessage('completed'),assistant()]; return resolved(); },
    feedback: async (id, next) => { calls.push(['feedback',id,next]); return feedback(next.value === 'up' ? 'like' : next.value === 'down' ? 'dislike' : null,next.reasons[0] || null); },
    turn: async () => pendingResult(),
    ...overrides,
  };
  const store = createConversationStore(api, { newId: () => NEXT, setTimer: () => null, clearTimer: () => {} });
  store.activate(USER);
  return {store,api,calls,setHistory: v => {history=v;}};
}

test('history hydrates saved feedback; account reset discards it and reopening restores backend state', async () => {
  const f=fixture();f.setHistory([userMessage('completed'),assistant(feedback('dislike','misread'))]);
  await f.store.open(C);
  assert.deepEqual(f.store.getState().feedbackById[A],{value:'down',reasons:['misread']});
  f.store.activate(OTHER);assert.deepEqual(f.store.getState().feedbackById,{});
  f.store.activate(USER);await f.store.open(C);
  assert.equal(f.store.getState().feedbackById[A].reasons[0],'misread');
});
test('rapid feedback changes are optimistic and serialized, coalescing intermediate intents', async () => {
  const first=defer();let n=0;
  const f=fixture({feedback:async (id,next) => { f.calls.push(next); if (++n===1) return first.promise; return feedback(next.value==='up'?'like':null); }});
  await f.store.open(C);
  const pending=f.store.changeFeedback(A,{value:'down',reasons:[]});
  void f.store.changeFeedback(A,{value:'down',reasons:['tone']});
  void f.store.changeFeedback(A,{value:'up',reasons:[]});
  assert.equal(f.calls.length,1);assert.equal(f.store.getState().feedbackById[A].value,'up');
  first.resolve(feedback('dislike'));await pending;
  assert.equal(f.calls.length,2);assert.deepEqual(f.calls[1],{value:'up',reasons:[]});
  assert.deepEqual(f.store.getState().feedbackById[A],{value:'up',reasons:[]});
});
test('identical rapid intents issue one write; dislike reason is a subsequent persisted revision', async () => {
  const first=defer();const f=fixture({feedback:async (id,next)=>{f.calls.push(next);return f.calls.length===1?first.promise:feedback('dislike',next.reasons[0]);}});
  await f.store.open(C);const pending=f.store.changeFeedback(A,{value:'down',reasons:[]});
  void f.store.changeFeedback(A,{value:'down',reasons:[]});first.resolve(feedback('dislike'));await pending;
  assert.equal(f.calls.length,1);await f.store.changeFeedback(A,{value:'down',reasons:['long']});
  assert.equal(f.calls.length,2);assert.equal(f.store.getState().feedbackById[A].reasons[0],'long');
});
test('latest failed feedback rolls back to confirmed server state; retry and removal remain available', async () => {
  let fail=true;const f=fixture({feedback:async ()=>{if(fail)throw new ApiError(503,'UNAVAILABLE');return feedback();}});
  f.setHistory([userMessage('completed'),assistant(feedback('dislike','tone'))]);await f.store.open(C);
  assert.equal(await f.store.changeFeedback(A,{value:'up',reasons:[]}),false);
  assert.deepEqual(f.store.getState().feedbackById[A],{value:'down',reasons:['tone']});
  assert.equal(f.store.getState().engagementError,'feedback');fail=false;
  assert.equal(await f.store.changeFeedback(A,{value:null,reasons:[]}),true);
  assert.deepEqual(f.store.getState().feedbackById[A],{value:null,reasons:[]});
});
test('lost feedback acknowledgement reconciles saved state using GET', async () => {
  const f=fixture({feedback:async ()=>{throw new ApiError(0,'NETWORK_ERROR');},readFeedback:async ()=>feedback('dislike','unhelpful')});
  await f.store.open(C);assert.equal(await f.store.changeFeedback(A,{value:'down',reasons:['unhelpful']}),true);
  assert.equal(f.store.getState().feedbackById[A].reasons[0],'unhelpful');assert.equal(f.store.getState().engagementError,null);
});
test('a stale history read cannot overwrite feedback committed while switching conversations', async () => {
  const write=defer();const f=fixture({feedback:async()=>write.promise});await f.store.open(C);
  const pending=f.store.changeFeedback(A,{value:'down',reasons:['tone']});
  const read=defer();f.api.messages=async()=>read.promise;const opening=f.store.open(C);
  write.resolve(feedback('dislike','tone'));await pending;
  read.resolve([userMessage('completed'),assistant(feedback())]);await opening;
  assert.deepEqual(f.store.getState().feedbackById[A],{value:'down',reasons:['tone']});
  f.api.feedback=async()=>{throw new ApiError(503,'UNAVAILABLE');};
  await f.store.changeFeedback(A,{value:'up',reasons:[]});
  assert.deepEqual(f.store.getState().feedbackById[A],{value:'down',reasons:['tone']});
});
test('owner switch fences late feedback and selection results', async () => {
  const write=defer();const f=fixture({feedback:async()=>write.promise});await f.store.open(C);
  const pending=f.store.changeFeedback(A,{value:'up',reasons:[]});f.store.activate(OTHER);write.resolve(feedback('like'));await pending;
  assert.deepEqual(f.store.getState().feedbackById,{});
  f.store.activate(USER);f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  const choose=defer();f.api.selectComparison=async()=>choose.promise;const selection=f.store.selectComparison(CLIENT,O2);
  f.store.activate(OTHER);choose.resolve(resolved());await selection;assert.equal(f.store.getState().comparison,null);assert.deepEqual(f.store.getState().messages,[]);
});
test('refresh recovers pending comparison once in backend order without generation or preference', async () => {
  const f=fixture();f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  assert.deepEqual(f.store.getState().comparison.alternatives.map(x=>x.id),[O2,O1]);
  assert.equal(f.store.getState().comparison.id,CLIENT);assert.equal(f.store.getState().comparisonIntro,false);
  assert.deepEqual(f.calls,['comparison']);assert.equal(f.store.getState().pending,null);
});
test('comparison_ready is terminal and does not become a finalized assistant message', async () => {
  const f=fixture();f.setHistory([userMessage('completed'),assistant()]);await f.store.open(C);
  f.setHistory([userMessage('awaiting_selection')]);assert.equal(await f.store.send('پیام ساختگی'),true);
  assert.equal(f.store.getState().comparison.alternatives[0].id,O2);assert.equal(f.store.getState().pending,null);
  assert.equal(f.store.getState().messages.filter(m=>m.role==='assistant').length,0);
});
test('explicit selection posts actual option ID once and waits for canonical history and animation', async () => {
  const ack=defer();const f=fixture({selectComparison:async(id,client,option)=>{f.calls.push(['select',id,client,option]);return ack.promise;}});
  f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  const selection=f.store.selectComparison(CLIENT,O2);assert.equal(await f.store.selectComparison(CLIENT,O1),false);
  assert.equal(f.store.getState().comparison.resolving,undefined);assert.equal(await f.store.send('ادامه'),false);
  f.setHistory([userMessage('completed'),assistant()]);ack.resolve(resolved());assert.equal(await selection,true);
  assert.deepEqual(f.calls[1],['select',C,CLIENT,O2]);assert.equal(f.store.getState().messages.length,1);
  assert.deepEqual(f.store.getState().comparison.resolving,{alternativeId:O2,mode:'chosen'});
  f.store.completeComparison(CLIENT);f.store.completeComparison(CLIENT);
  assert.equal(f.store.getState().comparison,null);assert.equal(f.store.getState().messages.length,2);
  assert.equal(f.store.getState().messages[1].id,A);
});
test('either visual alternative sends its actual identifier and keeps the confirmed canonical response', async () => {
  const f=fixture();f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  f.api.selectComparison=async(id,client,option)=>{assert.equal(option,O1);f.setHistory([userMessage('completed'),{...assistant(),content:'پاسخ اول ساختگی'}]);return {...resolved(),selectedOptionId:O1,text:'پاسخ اول ساختگی'};};
  await f.store.selectComparison(CLIENT,O1);f.store.completeComparison(CLIENT);
  assert.equal(f.store.getState().messages[1].content,'پاسخ اول ساختگی');
});
test('selection failure keeps both options retryable without starting the animation', async () => {
  const f=fixture({selectComparison:async()=>{throw new ApiError(503,'UNAVAILABLE');}});f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  assert.equal(await f.store.selectComparison(CLIENT,O1),false);assert.equal(f.store.getState().comparison.selecting,false);
  assert.equal(f.store.getState().comparison.resolving,undefined);assert.equal(f.store.getState().engagementError,'selection');
});
for(const status of [0,409]) test(`lost or conflicting selection (${status}) recovers the backend's automatic canonical choice`, async()=>{
  const f=fixture({selectComparison:async()=>{throw new ApiError(status,'CONFLICT');}});f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  f.api.comparison=async()=>resolved(false);f.setHistory([userMessage('completed'),assistant()]);
  assert.equal(await f.store.selectComparison(CLIENT,O1),true);
  assert.deepEqual(f.store.getState().comparison.resolving,{alternativeId:O2,mode:'settled'});
  f.store.completeComparison(CLIENT);assert.equal(f.store.getState().messages[1].id,A);
});
test('continuation sends only a new turn; backend chooses the prior canonical response', async () => {
  const f=fixture();f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  f.api.turn=async (id,client,text,signal,onDelta)=>{assert.equal(client,NEXT);f.setHistory([userMessage('completed'),assistant()]);onDelta('پاسخ');return done;};
  assert.equal(await f.store.send('ادامه'),true);assert.equal(f.calls.some(x=>Array.isArray(x)&&x[0]==='select'),false);
  assert.equal(f.store.getState().comparison,null);assert.equal(f.store.getState().messages[1].id,A);
});
test('failed next generation still reconciles an automatically resolved prior comparison', async () => {
  const f=fixture();f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);
  f.api.turn=async()=>{f.setHistory([userMessage('completed'),assistant()]);throw new ApiError(503,'AI_UNAVAILABLE');};
  assert.equal(await f.store.send('ادامه'),false);assert.equal(f.store.getState().comparison,null);
  assert.equal(f.store.getState().messages[1].id,A);assert.equal(f.store.getState().pending.clientTurnId,NEXT);
});
test('interrupted SSE recovers awaiting_selection with status and a single comparison read', async () => {
  const f=fixture({turn:async()=>{throw new ApiError(0,'STREAM_INTERRUPTED');},turnStatus:async()=>({...pendingResult(),comparison:undefined})});
  await f.store.open(C);f.setHistory([userMessage('awaiting_selection')]);assert.equal(await f.store.send('پیام ساختگی'),true);
  assert.equal(f.store.getState().comparison.id,NEXT);assert.equal(f.calls.filter(x=>x==='comparison').length,1);
});
test('refresh of a failed or running turn restores its exact replay UUID/text, with no automatic POST', async () => {
  for(const status of ['failed','running','queued','cancelled']){
    const f=fixture();f.setHistory([userMessage(status)]);await f.store.open(C);
    assert.equal(f.store.getState().pending.clientTurnId,CLIENT);assert.equal(f.store.getState().pending.text,'پیام ساختگی');assert.deepEqual(f.calls,[]);
  }
});
test('refresh racing automatic resolution renders canonical history', async () => {
  const f=fixture({comparison:async()=>{f.setHistory([userMessage('completed'),assistant()]);return resolved(false);}});
  f.setHistory([userMessage('awaiting_selection')]);await f.store.open(C);assert.equal(f.store.getState().comparison,null);assert.equal(f.store.getState().messages[1].id,A);
});
test('old failed turns never replace a newer completed conversation tail', async()=>{
  const f=fixture();f.setHistory([{...userMessage('failed'),id:O1},userMessage('completed'),assistant()]);await f.store.open(C);assert.equal(f.store.getState().pending,null);
});

test('real transport accepts comparison_ready and persists reason/null/removal through BFF JSON requests', async t => {
  const old=globalThis.fetch;activateTestBffSession();t.after(()=>{globalThis.fetch=old;clearUserBffSession();});const calls=[];
  globalThis.fetch=async(path,options)=>{
    calls.push({path,options});
    if(path.endsWith('/stream')) return new Response(`event: comparison_ready\ndata: ${JSON.stringify(pendingResult())}\n\n`,{headers:{'Content-Type':'text/event-stream'}});
    const body=options.body?JSON.parse(options.body):null;
    return new Response(JSON.stringify(feedback(body?.value??null,body?.reason??null)),{headers:{'Content-Type':'application/json'}});
  };
  const result=await conversationApi.turn(C,CLIENT,'پیام ساختگی',new AbortController().signal);
  assert.deepEqual(result.comparison.options.map(x=>x.optionId),[O2,O1]);
  await conversationApi.feedback(A,{value:'down',reasons:['tone']});
  assert.deepEqual(JSON.parse(calls[1].options.body),{value:'dislike',reason:'tone'});assert.equal(calls[1].options.credentials,'same-origin');
  await conversationApi.feedback(A,{value:null,reasons:[]});assert.equal(calls[2].options.method,'DELETE');
});
test('wire validator rejects invalid comparison events before exposing candidates', async t=>{
  const old=globalThis.fetch;activateTestBffSession();t.after(()=>{globalThis.fetch=old;clearUserBffSession();});
  for(const value of [null,{...pendingResult(),comparison:{...pair(),options:[pair().options[0]]}},
    {...pendingResult(),comparison:{...pair(),options:[pair().options[0],pair().options[0]]}}]){
    globalThis.fetch=async()=>new Response(`event: comparison_ready\ndata: ${JSON.stringify(value)}\n\n`,{headers:{'Content-Type':'text/event-stream'}});
    await assert.rejects(conversationApi.turn(C,CLIENT,'پیام ساختگی',new AbortController().signal),e=>e.code==='INVALID_RESPONSE');
  }
});

test('refresh and retry preserve a typed letter reference alongside engagement recovery', async () => {
  const reference = {id:O1,title:'نامهٔ ساختگی'};
  const f=fixture({
    turnStatus:async()=>({...done,status:'failed',assistantMessageId:undefined,text:undefined}),
    retryTurn:async()=>({...done,status:'queued',assistantMessageId:undefined,text:undefined}),
    turn:async(id,client,text,signal,onDelta,letterId)=>{
      assert.equal(client,CLIENT);assert.equal(text,'پیام ساختگی');assert.equal(letterId,O1);
      f.setHistory([userMessage('completed'),assistant()]);return done;
    },
  });
  f.setHistory([{...userMessage('failed'),letterReference:reference}]);await f.store.open(C);
  assert.deepEqual(f.store.getState().pending.letterReference,reference);
  assert.equal(await f.store.retry(),true);
});

test('comparison reads and selections use the published owner-scoped turn resource', async t => {
  const old=globalThis.fetch;activateTestBffSession();t.after(()=>{globalThis.fetch=old;clearUserBffSession();});const calls=[];
  globalThis.fetch=async(path,options)=>{
    assert.equal(path,`/api/v1/turns/${CLIENT}/comparison`);calls.push(options.method);
    if(options.method==='PUT') {
      assert.deepEqual(JSON.parse(options.body),{optionId:O2});
      assert.ok(options.headers['X-CSRF-Token']);
    }
    return new Response(JSON.stringify(options.method==='PUT'?resolved():pair()),{headers:{'Content-Type':'application/json'}});
  };
  assert.deepEqual((await conversationApi.comparison(C,CLIENT)).options,pair().options);
  assert.equal((await conversationApi.selectComparison(C,CLIENT,O2)).assistantMessageId,A);
  assert.deepEqual(calls,['GET','PUT']);
});
