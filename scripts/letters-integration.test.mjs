import { activateTestBffSession } from './test-auth-fixture.mjs';
activateTestBffSession();
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLetterStore } from '../src/features/letters/store.js';
import { letterApi } from '../src/features/letters/api.js';
const a = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const c = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const d = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const timestamp = '2026-11-04T00:00:00Z';
const letter = { id: b, kind: 'personalized', title: 'آگاهی از یک واکنش', salutation: null,
  paragraphs: ['گاهی پیش از پاسخ دادن مکث می‌کنیم.'], question: null, createdAt: timestamp, sourceConversationIds: [c], readAt: null, feedback: null, feedbackAt: null };
const next = { ...letter, id: d };
const tick = () => new Promise(resolve => setImmediate(resolve));
const page = (items, nextCursor = null, unreadCount = items.filter(l => !l.readAt).length) => ({ items, nextCursor, unreadCount });
const controls = granted => ({ consent: { personalized_letters: granted }, allowedConsentKeys: ['personalized_letters'] });

test('owner-scoped inbox, consent, receipt, feedback and deletion use exact BFF contracts', async () => {
  const saved = globalThis.fetch, calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (init.method === 'DELETE') return new Response(null, {status:204});
    const value = url.endsWith('/controls') ? controls(init.method === 'PATCH') : url.endsWith('/read') ? {...letter,readAt:timestamp} : url.endsWith('/feedback') ? {...letter,feedback:'helpful',feedbackAt:timestamp} : page([letter], b, 2);
    return new Response(JSON.stringify(value), {status:200});
  };
  try {
    assert.deepEqual(await letterApi.list({cursor:b}), page([letter],b,2));
    assert.equal(await letterApi.consent(), false);
    assert.equal(await letterApi.setConsent(true,{operationId:c}), true);
    assert.equal((await letterApi.markRead(b)).readAt,timestamp);
    assert.equal((await letterApi.feedback(b,'helpful')).feedback,'helpful');
    await letterApi.remove(b);
    assert.deepEqual(calls.map(x=>[x.init.method,x.url]), [['GET',`/api/v1/me/letters?cursor=${b}`],['GET','/api/v1/me/ai/controls'],['PATCH','/api/v1/me/ai/controls'],['PUT',`/api/v1/me/letters/${b}/read`],['PUT',`/api/v1/me/letters/${b}/feedback`],['DELETE',`/api/v1/me/letters/${b}`]]);
    assert.deepEqual(JSON.parse(calls[2].init.body), {operationId:c,consent:{personalized_letters:true}});
    assert.deepEqual(JSON.parse(calls[4].init.body), {feedback:'helpful'});
    assert.ok(calls.every(x=>x.init.credentials==='same-origin'));
    assert.ok(calls.slice(2).every(x=>x.init.headers['X-CSRF-Token']==='unit-test-only-csrf-token'));
    assert.equal(letterApi.generate,undefined);
    await assert.rejects(letterApi.remove('not-a-uuid'), /Invalid letter id/);
    await assert.rejects(letterApi.feedback(b,'invalid'), /Invalid feedback/);
    await assert.rejects(letterApi.list({cursor:'bad'}), /Invalid cursor/);
  } finally { globalThis.fetch = saved; }
});

test('server unread count spans pages; read, feedback and deletion update local projection', async () => {
  const store = createLetterStore({ async list({cursor}) { return cursor ? page([next],null,2) : page([letter],b,2); }, async consent(){return false;}, async setConsent(v){return v;}, async markRead(){return {...letter,readAt:timestamp};}, async feedback(){return {...letter,readAt:timestamp,feedback:'incorrect_insight',feedbackAt:timestamp};}, async remove(){} },{newId:()=>c});
  store.activate(a); await tick();
  assert.equal(store.getState().unreadCount,2);
  assert.equal(store.getState().consent,false);
  assert.equal(await store.setConsent(true),true);
  assert.equal(store.getState().consent,true);
  assert.equal(await store.loadMore(),true);
  assert.deepEqual(store.getState().letters.map(l=>l.id),[b,d]);
  assert.equal(await store.markRead(b),true);
  assert.equal(store.getState().unreadCount,1);
  assert.equal(await store.markRead(b),true);
  assert.equal(store.getState().unreadCount,1);
  assert.equal(await store.feedback(b,'incorrect_insight'),true);
  assert.equal(store.getState().letters[0].feedback,'incorrect_insight');
  assert.equal(await store.remove(d),true);
  assert.equal(store.getState().unreadCount,0);
  store.activate(c);
  assert.equal(store.getState().letters.length,0);
  assert.equal(store.getState().consent,null);
  store.reset(); await tick();
  assert.equal(store.getState().userId,null);
});

test('late list and owner changes cannot restore stale receipts or expose prior owner data', async () => {
  let finish;
  let calls=0;
  const store=createLetterStore({ async list(){if (++calls===1) return page([letter]); return new Promise(r=>{finish=r;});}, async markRead(){return {...letter,readAt:timestamp};} });
  store.activate(a);await tick();
  const reload=store.load();
  assert.equal(await store.markRead(b),true);
  finish(page([letter]));await reload;
  assert.equal(store.getState().letters[0].readAt,timestamp);
  const again=store.load();const oldFinish=finish;
  store.activate(c);oldFinish(page([letter]));await again;
  assert.equal(store.getState().letters.length,0);
  store.reset();finish(page([letter]));await tick();
  assert.equal(store.getState().letters.length,0);
});

test('ambiguous consent retry uses the same operation id; failure does not fake consent', async () => {
  const operations=[];
  const store=createLetterStore({async list(){return page([]);},async consent(){return false;},async setConsent(v,{operationId}){operations.push(operationId);if(operations.length===1)throw new Error('offline');return v;}},{newId:()=>c});
  store.activate(a);await tick();
  assert.equal(await store.setConsent(true),false);
  assert.equal(store.getState().consent,false);
  assert.equal(await store.setConsent(true),true);
  assert.deepEqual(operations,[c,c]);
});

test('letters inbox has consent, read, feedback and deletion without manual generation',()=>{
  const screen=readFileSync(new URL('../src/screens/Letters.jsx',import.meta.url),'utf8');
  assert.match(screen,/<LetterSetting[\s\S]*title="دریافت نامه‌های شخصی"/);assert.match(screen,/onReadLetter/);assert.match(screen,/incorrect_insight/);assert.match(screen,/onDeleteLetter/);
  assert.doesNotMatch(screen,/onCreateLetter|SAMPLE_LETTER|<textarea/);
});


test('new enabled preference and prior missing/false controls remain server-authoritative', async () => {
  const saved = globalThis.fetch;
  try {
    for (const [consent, expected] of [[{personalized_letters:true},true],[{personalized_letters:false},false],[{},false]]) {
      globalThis.fetch = async () => new Response(JSON.stringify({consent,allowedConsentKeys:['personalized_letters']}),{status:200});
      assert.equal(await letterApi.consent(),expected);
    }
  } finally { globalThis.fetch = saved; }
});

test('inbox settings and push permission controls mount only on demand', () => {
  const screen = readFileSync(new URL('../src/screens/Letters.jsx',import.meta.url),'utf8');
  assert.match(screen,/useState\(false\)/);
  assert.match(screen,/aria-label="تنظیمات نامه‌ها"[^\n]*aria-haspopup="dialog"/);
  assert.match(screen,/\{settingsOpen && <BottomSheet[\s\S]*<PushControl[\s\S]*<\/BottomSheet>\}/);
  const before = screen.split('{settingsOpen && <BottomSheet')[0];
  assert.doesNotMatch(before, /<LetterSetting|role="switch"|<PushControl/);
});


test('both letter settings use the same accessible native switch', () => {
  const control = readFileSync(new URL('../src/features/letters/LetterSetting.jsx',import.meta.url),'utf8');
  const push = readFileSync(new URL('../src/features/letters/PushControl.jsx',import.meta.url),'utf8');
  assert.match(control, /type="checkbox" role="switch" aria-labelledby=\{titleId\}/);
  assert.match(control, /aria-describedby=\{description \? descriptionId : undefined\}/);
  assert.match(control, /checked=\{checked\} disabled=\{disabled\}/);
  assert.match(push, /<LetterSetting[\s\S]*title="اعلان نامه‌های جدید"/);
  assert.match(push, /onChange=\{checked => action\(checked \? 'enable' : 'disable'\)\}/);
  assert.doesNotMatch(push.split('return <LetterSetting')[1], /متن نامه در اعلان نمایش داده|>خاموش کردن<|>فعال کردن</);
});
