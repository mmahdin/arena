import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLetterReplyMessage } from '../src/features/letters/discuss.js';
import { conversationApi } from '../src/features/conversation/api.js';
import { createConversationStore } from '../src/features/conversation/store.js';
import { ApiError } from '../src/core/api/http.js';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',C='cccccccc-cccc-4ccc-8ccc-cccccccccccc',T='dddddddd-dddd-4ddd-8ddd-dddddddddddd',L='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const text='این قسمت برام مهمه',ref={id:L,title:'نامه یک'},date='2026-11-04T00:00:00Z';
const pair=[{id:A,role:'user',content:text,createdAt:date,letterReference:ref},{id:B,role:'assistant',content:'پاسخ',createdAt:date}];
const completed={turnId:T,userMessageId:A,assistantMessageId:B,status:'completed',degraded:false,text:'پاسخ'};
test('SSE sends only original user text plus typed letter ID; history uses compact reference',async()=>{
  const saved=globalThis.fetch,calls=[];
  globalThis.fetch=async(path,opts)=>{calls.push(opts);return path.endsWith('/stream')?new Response(`event: done\ndata: ${JSON.stringify(completed)}\n\n`,{headers:{'Content-Type':'text/event-stream'}}):new Response(JSON.stringify({items:pair}));};
  try {await conversationApi.turn(C,T,text,undefined,()=>{},L);assert.deepEqual(JSON.parse(calls[0].body),{clientTurnId:T,message:text,letterId:L});assert.deepEqual(await conversationApi.messages(C),pair);}finally{globalThis.fetch=saved;}
});
test('failed typed send retries same turn id, text and letter id',async()=>{
  let fail=true;const calls=[];
  const store=createConversationStore({async create(){return {id:C,title:'گفتگو',createdAt:date,updatedAt:date};},async list(){return [];},async messages(){return pair;},async turn(id,turnId,msg,signal,delta,letterId){calls.push([id,turnId,msg,letterId]);if(fail)throw new ApiError(503,'AI_UNAVAILABLE');return completed;},async turnStatus(){return {turnId:T,status:'failed'};},async retryTurn(){return {turnId:T,status:'queued'};}},{newId:()=>T});
  store.activate(A);assert.equal(await store.send(text,ref),false);assert.deepEqual(store.getState().pending.letterReference,ref);fail=false;assert.equal(await store.retry(),true);assert.deepEqual(calls,[[C,T,text,L],[C,T,text,L]]);assert.deepEqual(store.getState().messages,pair);store.reset();
});
test('legacy stored text remains readable without a new injection helper',()=>{
  const old=text+'\n\n[[HAMRAH_LETTER_CONTEXT_V1]]\nعنوان: نامه یک\nمتن نامه:\nمتن قدیمی\n[[/HAMRAH_LETTER_CONTEXT_V1]]';
  assert.deepEqual(parseLetterReplyMessage(old),{text,reference:{title:'نامه یک'}});
  const chat=readFileSync(new URL('../src/screens/Main.jsx',import.meta.url),'utf8');assert.match(chat,/message\.letterReference/);assert.match(chat,/pendingTurn\.letterReference/);
});
