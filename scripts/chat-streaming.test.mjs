import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { conversationApi } from '../src/features/conversation/api.js';
import { createConversationStore } from '../src/features/conversation/store.js';
import { ApiError } from '../src/core/api/http.js';
import { browserAuthContext, clearUserBffSession } from '../src/core/api/browserAuthState.js';
import { activateTestBffSession, TEST_USER_ID as USER, TEST_USER_ID_2 as OTHER } from './test-auth-fixture.mjs';
import { createAuthDevEdge } from './auth-dev-edge.mjs';

const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const T = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const TURN = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MESSAGE = 'پیام ساختگی';
const FINAL = 'پاسخ نهایی آزمایشی 🌱';
const done = { turnId: TURN, userMessageId: A, assistantMessageId: B, status: 'completed', degraded: false, text: FINAL };
const inFlight = { turnId: TURN, userMessageId: A, status: 'running', degraded: false };
const failed = { ...inFlight, status: 'failed' };
const conversation = {id: C, title: 'گفت‌وگوی آزمایشی', createdAt:'2026-11-30T00:00:00Z', updatedAt:'2026-11-30T00:00:00Z'};
const pair = [
  { id: A, role: 'user', content: MESSAGE, createdAt: conversation.createdAt },
  { id: B, role: 'assistant', content: FINAL, createdAt: conversation.updatedAt },
];
const event = (name, value, eol = '\n') => `event: ${name}${eol}data: ${JSON.stringify(value)}${eol}${eol}`;
const delta = text => event('delta', {text});
const encode = text => new TextEncoder().encode(text);
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: {'Content-Type':'application/json'} });
const sse = body => new Response(body, {headers: {'Content-Type': 'text/event-stream; charset=utf-8'}});
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; };
const tick = () => new Promise(resolve => setImmediate(resolve));
function withFetch(t, handler) {
  const old = globalThis.fetch;
  activateTestBffSession();
  globalThis.fetch = handler;
  t.after(() => { globalThis.fetch = old; clearUserBffSession(); });
}
function storeFixture(overrides = {}) {
  const calls = [];
  const api = {
    calls,
    async create() { calls.push('create'); return conversation; },
    async messages() { calls.push('messages'); return pair; },
    async list() { calls.push('list'); return [conversation]; },
    async turnStatus(id, key) { calls.push(['status',id,key]); return done; },
    async retryTurn(id,key) { calls.push(['requeue',id,key]); return {...inFlight,status:'queued'}; },
    async turn(id,key,text,signal,onDelta) { calls.push(['turn',id,key,text]); onDelta('پاسخ موقت'); return done; },
    ...overrides,
  };
  const store = createConversationStore(api, {newId: () => T});
  store.activate(USER);
  return {api,store,calls};
}

test('UTF-8 Persian and emoji survive arbitrary byte splits, CRLF and multiline SSE fields', async t => {
  const raw = ': keepalive\r\n\r\n' + event('delta',{text:'سلام 🌱'},'\r\n') +
    'event: delta\rdata: {\rdata: "text": "\\nادامه"}\r\r' + event('done',done,'\r\n');
  const bytes = encode(raw);
  withFetch(t, async (path,options) => {
    assert.equal(path,`/api/v1/conversations/${C}/turns/stream`);
    assert.equal(options.method,'POST');
    assert.equal(options.credentials,'same-origin');
    assert.equal(options.cache,'no-store');
    assert.equal(options.headers.Accept,'text/event-stream');
    assert.equal(options.headers['X-CSRF-Token'],'unit-test-only-csrf-token');
    assert.deepEqual(JSON.parse(options.body),{clientTurnId:T,message:MESSAGE});
    return sse(new ReadableStream({start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    }}));
  });
  const chunks = [];
  const result = await conversationApi.turn(C,T,MESSAGE,undefined,text => chunks.push(text));
  assert.deepEqual(chunks,['سلام 🌱','\nادامه']);
  assert.deepEqual(result,done);
});

test('first delta is visible in the store while the network stream is still open; done reconciles once', async t => {
  const first = deferred();
  let controller;
  let messagesReads = 0;
  const seen = [];
  withFetch(t, async (path,opts) => {
    seen.push([path,opts.method]);
    if (path.endsWith('/turns/stream')) return sse(new ReadableStream({start(c) { controller = c; }}));
    if (path.endsWith('/messages')) { messagesReads++; return json({items:pair}); }
    if (opts.method === 'POST') { assert.equal(opts.body, undefined); return json(conversation,201); }
    return json({items:[conversation]});
  });
  const store = createConversationStore(conversationApi,{newId:()=>T});
  store.activate(USER);
  const unsub = store.subscribe(s => { if (s.streamText === 'پاسخ اول') first.resolve(); });
  t.after(unsub);
  const pending = store.send(MESSAGE);
  await tick();
  assert.ok(controller);
  controller.enqueue(encode(delta('پاسخ اول')));
  await first.promise;
  assert.equal(store.getState().sending,true);
  assert.equal(store.getState().streamText,'پاسخ اول');
  assert.equal(store.getState().messages.length,0);
  assert.equal(messagesReads,0);
  assert.equal(await store.send('پیام دوم'),false);
  assert.equal(store.startNew(),false);
  controller.enqueue(encode(delta(' ادامه')));
  controller.enqueue(encode(event('done',done)));
  controller.close();
  assert.equal(await pending,true);
  assert.equal(store.getState().streamText,'');
  assert.deepEqual(store.getState().messages,pair);
  assert.equal(store.getState().pending,null);
  assert.equal(messagesReads,1);
  assert.equal(seen.filter(([path,method]) => method === 'POST' && path.includes('/turns')).length,1);
});

test('completed replay can have zero deltas and does not wait for EOF', async t => {
  let cancelled = false;
  withFetch(t,async () => sse(new ReadableStream({
    start(c) {c.enqueue(encode(event('done',done)));},
    cancel() {cancelled = true;},
  })));
  const chunks=[];
  assert.deepEqual(await conversationApi.turn(C,T,MESSAGE,undefined,v=>chunks.push(v)),done);
  assert.deepEqual(chunks,[]);
  assert.equal(cancelled,true);
});

test('pre-stream Problem Details and late 401 use the shared BFF auth boundary', async t => {
  let status = 429;
  withFetch(t,async () => json({code:status===401?'SESSION_INVALID':'RATE_LIMITED',title:'private prose'},status));
  await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.status===429 && e.code==='RATE_LIMITED');
  status = 401;
  await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.status===401 && e.code==='SESSION_INVALID');
  assert.equal(browserAuthContext().principalId,null);
  await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.status===403 && e.code==='CSRF_TOKEN_UNAVAILABLE');
});

test('late 401 from old stream cannot clear newer account session', async t => {
  const old = deferred();
  withFetch(t,async()=>old.promise);
  const request = conversationApi.turn(C,T,MESSAGE);
  activateTestBffSession(OTHER);
  old.resolve(json({code:'SESSION_INVALID'},401));
  await assert.rejects(request,e=>e.status===401);
  assert.equal(browserAuthContext().principalId,OTHER);
});

test('reject malformed, missing-terminal, oversized or non-SSE responses', async t => {
  let response;
  withFetch(t,async()=>response);
  for (const [body,code] of [
    [delta('ناقص'),'STREAM_INTERRUPTED'],
    ['event: done\ndata: {broken}\n\n','INVALID_RESPONSE'],
    [event('done',{...done,status:'unknown'}),'INVALID_RESPONSE'],
    [event('done',{...done,assistantMessageId:null}),'INVALID_RESPONSE'],
    [event('delta',{text:42}),'INVALID_RESPONSE'],
    [event('unknown',{}),'INVALID_RESPONSE'],
    [delta('x'.repeat(65537)),'INVALID_RESPONSE'],
    ['data: '+ 'x'.repeat(1024*1024+1),'INVALID_RESPONSE'],
    [event('done',done).slice(0,-1),'STREAM_INTERRUPTED'],
  ]) {
    response=sse(body);
    await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.code===code);
  }
  response=json(done);
  await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.code==='INVALID_RESPONSE');
  response=sse(new Uint8Array([0xff]));
  await assert.rejects(conversationApi.turn(C,T,MESSAGE),e=>e.code==='INVALID_RESPONSE');
});

test('in-stream failure removes provisional text and explicit retry requeues original ID only', async t => {
  let mode='first';
  const calls=[];
  withFetch(t,async (path,opts)=>{
    calls.push({path,method:opts.method,body:opts.body});
    if(path.endsWith('/turns/stream')) return sse(mode==='first'?delta('نباید باقی بماند')+event('error',{code:'AI_UNAVAILABLE',turnId:TURN}):delta('پاسخ تازه')+event('done',done));
    if(path.endsWith(`/turns/${T}`)) return json(failed);
    if(path.endsWith('/retry')) return json({...inFlight,status:'queued'},202);
    if(path.endsWith('/messages')) return json({items:pair});
    if(opts.method==='POST') return json(conversation,201);
    return json({items:[conversation]});
  });
  const store = createConversationStore(conversationApi,{newId:()=>T});store.activate(USER);
  assert.equal(await store.send(MESSAGE),false);
  assert.equal(store.getState().streamText,'');
  assert.deepEqual(store.getState().messages,[]);
  assert.equal(store.getState().pending.clientTurnId,T);
  assert.equal(store.getState().messageError,'AI_UNAVAILABLE');
  mode='retry';assert.equal(await store.retry(),true);
  assert.deepEqual(store.getState().messages,pair);
  const turnPosts=calls.filter(c=>c.method==='POST' && c.path.endsWith('/turns/stream'));
  assert.equal(turnPosts.length,2);
  assert.deepEqual(turnPosts.map(c=>JSON.parse(c.body)),Array(2).fill({clientTurnId:T,message:MESSAGE}));
  assert.equal(calls.filter(c=>c.path.endsWith('/retry')).length,1);
});

test('timeout preserves incomplete text and retry replaces it with one canonical reply', async t => {
  let attempts = 0;
  withFetch(t, async (path, opts) => {
    if (path.endsWith('/turns/stream')) {
      attempts++;
      return sse(attempts === 1
        ? delta('بخش اول پاسخ') + event('error', {code: 'TURN_TIMEOUT', turnId: TURN})
        : delta('پاسخ جدید') + event('done', done));
    }
    if (path.endsWith(`/turns/${T}`)) return json(failed);
    if (path.endsWith('/retry')) return json({...inFlight, status: 'queued'}, 202);
    if (path.endsWith('/messages')) return json({items: pair});
    if (opts.method === 'POST') return json(conversation, 201);
    return json({items: [conversation]});
  });
  const store = createConversationStore(conversationApi, {newId: () => T});
  store.activate(USER);
  assert.equal(await store.send(MESSAGE), false);
  assert.equal(store.getState().messageError, 'TURN_TIMEOUT');
  assert.equal(store.getState().streamText, 'بخش اول پاسخ');
  assert.deepEqual(store.getState().messages, []);
  assert.equal(store.getState().sending, false);
  assert.equal(await store.retry(), true);
  assert.equal(store.getState().streamText, '');
  assert.equal(store.getState().pending, null);
  assert.deepEqual(store.getState().messages, pair);
});

test('switching account clears a timed-out provisional reply', async () => {
  const {store} = storeFixture({
    async turn(id, key, text, signal, onDelta) {
      onDelta('پاسخ ناقص');
      throw new ApiError(503, 'TURN_TIMEOUT');
    },
  });
  assert.equal(await store.send(MESSAGE), false);
  assert.equal(store.getState().streamText, 'پاسخ ناقص');
  store.activate(OTHER);
  assert.equal(store.getState().streamText, '');
  assert.equal(store.getState().pending, null);
  assert.deepEqual(store.getState().messages, []);
});

test('lost done after commit recovers via read-only status without a second POST', async t => {
  let posts=0, reads=0;
  withFetch(t,async(path,opts)=>{
    if(path.endsWith('/turns/stream')) {posts++;return sse(delta('پاسخ ناقص'));}
    if(path.endsWith(`/turns/${T}`)) {reads++;return json(done);}
    if(path.endsWith('/messages'))return json({items:pair});
    if(opts.method==='POST')return json(conversation,201);
    return json({items:[conversation]});
  });
  const store=createConversationStore(conversationApi,{newId:()=>T});store.activate(USER);
  assert.equal(await store.send(MESSAGE),true);
  assert.equal(posts,1);assert.equal(reads,1);
  assert.deepEqual(store.getState().messages,pair);
});

test('queued/running done is not success; retry reads committed status and never redispatches', async () => {
  const {store,api,calls}=storeFixture({async turn(id,key,text){calls.push(['turn',id,key,text]);return inFlight;}});
  assert.equal(await store.send(MESSAGE),false);
  assert.equal(store.getState().messageError,'TURN_ALREADY_PROCESSING');
  assert.equal(store.getState().pending.clientTurnId,T);
  assert.equal(await store.retry(),true);
  assert.equal(calls.filter(c=>Array.isArray(c)&&c[0]==='turn').length,1);
  assert.equal(calls.filter(c=>Array.isArray(c)&&c[0]==='requeue').length,0);
  assert.deepEqual(store.getState().messages,pair);
});

test('history failure after done preserves original turn; retry does not regenerate', async () => {
  let first=true;
  const {store,calls}=storeFixture({async messages(){if(first){first=false;throw new ApiError(503,'DB_UNAVAILABLE');}return pair;}});
  assert.equal(await store.send(MESSAGE),false);
  assert.equal(store.getState().streamText,'');
  assert.equal(store.getState().pending.clientTurnId,T);
  assert.equal(await store.retry(),true);
  assert.equal(calls.filter(c=>Array.isArray(c)&&c[0]==='turn').length,1);
  assert.deepEqual(store.getState().messages,pair);
});

test('logout / owner switch aborts stream and fences late delta and completion callbacks', async () => {
  const waiting=deferred();
  let push,signal;
  const {store}=storeFixture({async turn(id,key,text,s,onDelta){signal=s;push=onDelta;onDelta('متن خصوصی آزمایشی');await waiting.promise;onDelta('دیررس');return done;}});
  const result=store.send(MESSAGE);await tick();
  assert.ok(store.getState().streamText);
  store.activate(OTHER);assert.equal(signal.aborted,true);
  push('دیررس');waiting.resolve();
  assert.equal(await result,false);
  assert.equal(store.getState().userId,OTHER);
  assert.equal(store.getState().streamText,'');
  assert.equal(store.getState().pending,null);
  assert.deepEqual(store.getState().messages,[]);
});

test('SSE reader cancels on explicit abort, even if a test transport ignores the signal', async t => {
  const aborter = new AbortController();
  let cancelled=false;
  withFetch(t,async()=>sse(new ReadableStream({start(c){c.enqueue(encode(delta('متن')));},cancel(){cancelled=true;}})));
  await assert.rejects(conversationApi.turn(C,T,MESSAGE,aborter.signal,()=>aborter.abort()),e=>e.name==='AbortError');
  assert.equal(cancelled,true);
});

test('abort releases an idle SSE reader without waiting for another chunk', async t => {
  const aborter = new AbortController();
  const first = deferred();
  let cancelled = false;
  withFetch(t, async () => sse(new ReadableStream({
    start(c) { c.enqueue(encode(delta('متن'))); }, cancel() { cancelled = true; },
  })));
  const result = conversationApi.turn(C,T,MESSAGE,aborter.signal,()=>first.resolve());
  await first.promise;
  await tick();
  aborter.abort();
  await assert.rejects(result,e=>e.name==='AbortError');
  assert.equal(cancelled,true);
});

test('unauthorized status recovery clears old owner, pending text and provisional reply', async () => {
  let unauthorized = 0;
  const {api} = storeFixture({
    async turn(id,key,text,signal,onDelta) { onDelta('متن موقت'); throw new ApiError(0,'STREAM_INTERRUPTED'); },
    async turnStatus() { throw new ApiError(401,'SESSION_INVALID'); },
  });
  const store = createConversationStore(api,{newId:()=>T,onUnauthorized:()=>unauthorized++});
  store.activate(USER);
  assert.equal(await store.send(MESSAGE),false);
  assert.equal(unauthorized,1);
  assert.equal(store.getState().userId,null);
  assert.equal(store.getState().streamText,'');
  assert.equal(store.getState().pending,null);
});

test('local auth edge forwards the first SSE event before upstream finishes (real loopback HTTP)', {timeout: 5000}, async t => {
  const release = deferred();
  const upstream = http.createServer(async(req,res)=>{
    req.resume();
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache','X-Accel-Buffering':'no'});
    res.write(delta('بخش نخست'));
    await release.promise;
    res.end(event('done',done));
  });
  const listen = server => new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)));
  const port = await listen(upstream);
  const edge = createAuthDevEdge({apiTarget:`http://127.0.0.1:${port}`});
  const edgePort = await listen(edge);
  t.after(()=>{release.resolve();edge.closeAllConnections();upstream.closeAllConnections();edge.close();upstream.close();});
  const first = deferred();
  const result = new Promise((resolve,reject)=>{
    const request=http.request({hostname:'127.0.0.1',port:edgePort,path:`/api/v1/conversations/${C}/turns/stream`,method:'POST',headers:{host:'app.localhost:8080'}},res=>{
      let body='';res.setEncoding('utf8');res.on('data',chunk=>{body+=chunk;if(body.includes('بخش نخست'))first.resolve(body);});res.on('end',()=>resolve(body));
    });request.on('error',reject);request.end(JSON.stringify({clientTurnId:T,message:MESSAGE}));
  });
  try { const initial=await first.promise;assert.match(initial,/event: delta/);assert.doesNotMatch(initial,/event: done/); }
  finally {release.resolve();}
  assert.match(await result,/event: done/);
});

test('UI renders provisional content without saved-message tools and proxy is explicitly unbuffered', () => {
  const main=readFileSync(new URL('../src/screens/Main.jsx',import.meta.url),'utf8');
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
  const nginx=readFileSync(new URL('../docker/nginx.conf.template',import.meta.url),'utf8');
  assert.match(app,/streamText: chat\.streamText/);
  const block=main.slice(main.indexOf('data-streaming-reply='),main.indexOf('className="typing-indicator"',main.indexOf('data-streaming-reply=')));
  assert.match(block,/<ChatMarkdown text=\{streamText\} \/>/);
  assert.doesNotMatch(block,/MessageTools|data-message-id/);
  assert.match(main,/scrollToBottom\(sending \|\| !messages.length \? 'auto'/);
  const location=nginx.slice(nginx.indexOf('location /api/v1/'),nginx.indexOf('location = /index.html'));
  for(const setting of ['proxy_buffering off;','proxy_cache off;','gzip off;'])assert.ok(location.includes(setting),setting);
});
