import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { applicationKey, endpointDigest, pushApi, pushSupported, samePushSession, subscriptionMatchesKey, pushSettingState } from '../src/features/letters/push.js';
import { rememberUserBffSession, clearUserBffSession, browserAuthContext } from '../src/core/api/browserAuthState.js';
const key = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 9)]).toString('base64url');
const endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic-test';
const digest = createHash('sha256').update(endpoint).digest('hex');

test('device key and endpoint digest are exact; insecure contexts are unsupported', async () => {
  const bytes = applicationKey(key);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 4);
  assert.throws(() => applicationKey('bad'));
  assert.equal(subscriptionMatchesKey({options:{applicationServerKey:bytes.buffer}},key),true);
  assert.equal(subscriptionMatchesKey({options:{applicationServerKey:new Uint8Array(65).buffer}},key),false);
  assert.equal(await endpointDigest(endpoint,webcrypto.subtle),digest);
  assert.equal(pushSupported({isSecureContext:false}),false);
  assert.equal(pushSupported({isSecureContext:true,navigator:{serviceWorker:{}},PushManager:{},Notification:{},crypto:webcrypto}),true);
});
test('subscription changes use same-origin BFF, CSRF, exact fields and session fences',async()=>{
  const original=globalThis.fetch, requests=[];
  rememberUserBffSession({principalType:'user',principalId:'synthetic-a',csrfToken:'test-token-a'});
  const prior=browserAuthContext();
  globalThis.fetch=async (path,options)=>{
    requests.push({path,options});
    return options.method==='GET'?new Response(JSON.stringify({available:true,registered:true,publicKey:key,endpointDigest:digest})):new Response(null,{status:204});
  };
  try {
    assert.equal((await pushApi.status()).registered,true);
    await pushApi.register(endpoint,key);
    await pushApi.remove();
    assert.equal(requests.length,3);
    assert.ok(requests.every(x=>x.path==='/api/v1/me/letter-push'&&x.options.credentials==='same-origin'&&x.options.cache==='no-store'));
    assert.deepEqual(JSON.parse(requests[1].options.body),{endpoint,publicKey:key});
    assert.equal(requests[1].options.headers['X-CSRF-Token'],'test-token-a');
    assert.equal(requests[2].options.headers['X-CSRF-Token'],'test-token-a');
    assert.equal(samePushSession(prior),true);
    rememberUserBffSession({principalType:'user',principalId:'synthetic-b',csrfToken:'test-token-b'});
    assert.equal(samePushSession(prior),false);
    globalThis.fetch=async()=>new Response(JSON.stringify({available:true,registered:true,publicKey:'bad',endpointDigest:digest}));
    await assert.rejects(pushApi.status());
  } finally {globalThis.fetch=original;clearUserBffSession();}
});
function worker(windows=[]){
  const handlers={},shown=[],opened=[];
  const self={location:{origin:'https://app.example.test'},addEventListener:(name,fn)=>handlers[name]=fn,
    registration:{showNotification:async (...args)=>shown.push(args)},skipWaiting:async()=>{},clients:{claim:async()=>{},matchAll:async()=>windows,openWindow:async url=>opened.push(url)}};
  runInNewContext(readFileSync(new URL('../public/letter-push-sw.js',import.meta.url),'utf8'),{self,URL});
  return {handlers,shown,opened};
}
async function fire(handler,fields={}){let task;handler({...fields,waitUntil:p=>{task=p;}});assert.ok(task);await task;}
test('service worker ignores arbitrary payload and never handles private HTTP requests',async()=>{
  const {handlers,shown}=worker();
  await fire(handlers.push,{data:{text(){throw Error('must not inspect push payload');}}});
  assert.equal(shown[0][0],'تیا');
  assert.equal(shown[0][1].body,'خبر تازه‌ای در تیا داری.');
  assert.equal(shown[0][1].tag,'theia-letter-update');
  assert.equal(shown[0][1].data,undefined);
  assert.equal(handlers.fetch,undefined);
});
test('notification click opens a fixed authenticated app route, not a supplied URL',async()=>{
  let closed=false;
  const {handlers,opened}=worker([{url:'https://unrelated.example.test/',navigate(){throw Error('wrong origin');}}]);
  await fire(handlers.notificationclick,{notification:{data:{url:'https://malicious.test'},close(){closed=true;}}});
  assert.equal(closed,true);
  assert.deepEqual(opened,['https://app.example.test/?next=letter#/letter']);
});
test('notification click navigates an existing app window back to the inbox and focuses it',async()=>{
  const navigated=[];let focused=false;
  const {handlers,opened}=worker([{url:'https://app.example.test/#/chat',async navigate(url){navigated.push(url);return {async focus(){focused=true;}};}}]);
  await fire(handlers.notificationclick,{notification:{close(){}}});
  assert.deepEqual(navigated,['https://app.example.test/?next=letter#/letter']);
  assert.equal(focused,true);
  assert.equal(opened.length,0);
});


test('push switch derives its value from registration and never enables unavailable or unconsented delivery', () => {
  const state = (overrides = {}, changes = {}) => pushSettingState({
    supported: true, consent: true, phase: 'ready', snapshot: {
      status: { available: true, registered: false, publicKey: key }, reg: {}, sub: null,
      matches: false, permission: 'default', ...changes,
    }, ...overrides,
  });
  assert.equal(state().checked, false);
  assert.equal(state().disabled, false);
  for (const overrides of [{ supported: false }, { consent: false }, { consent: null }, { phase: 'loading' }, { phase: 'saving' }, { phase: 'error' }, { snapshot: null }]) {
    assert.equal(state(overrides).disabled, true);
  }
  assert.equal(state({}, { permission: 'denied' }).disabled, true);
  assert.equal(state({}, { reg: null }).disabled, true);
  assert.equal(state({}, { status: { available: false, registered: false } }).disabled, true);
  assert.equal(state({ phase: 'error' }).retry, true);
  const active = { status: { available: true, registered: true, publicKey: key }, matches: true, permission: 'granted' };
  assert.equal(state({}, active).checked, true);
  assert.equal(state({}, active).disabled, false);
  assert.equal(state({}, active).description, 'روی این دستگاه فعاله.');
  // Revocation remains possible for registered devices after consent or permissions change.
  assert.equal(state({ consent: false }, active).disabled, false);
  assert.equal(state({}, { ...active, permission: 'denied' }).disabled, false);
  assert.equal(state({}, { status: { available: false, registered: true } }).disabled, false);
  assert.match(state({}, { ...active, matches: false }).description, /خاموش و دوباره روشن/);
  const stale = { sub: { options: { applicationServerKey: new Uint8Array(65).buffer } } };
  assert.equal(state({}, stale).disabled, true);
  assert.equal(state({}, stale).reset, true);
  assert.equal(state({ consent: false }, stale).reset, false);
});
