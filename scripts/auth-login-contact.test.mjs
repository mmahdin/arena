import { test } from 'node:test';
import assert from 'node:assert/strict';
import { userAuthApi } from '../src/features/auth/api.js';
import { createUserAuthStore } from '../src/features/auth/sessionStore.js';
import { fakeSession, TEST_USER_ID, TEST_USER_ID_2 } from './test-auth-fixture.mjs';

const session = async extra => userAuthApi.session(undefined, async () => new Response(JSON.stringify({...fakeSession(), ...extra})));
test('session display accepts only contact matching verified SMS or Google method',async()=>{
 for(const [extra,want] of [
  [{loginMethod:'sms',loginContact:'+989100000000'},'+989100000000'],
  [{loginMethod:'google',loginContact:'synthetic@example.invalid'},'synthetic@example.invalid'],
  [{loginMethod:'sms',loginContact:'synthetic@example.invalid'},null],
  [{loginMethod:'google',loginContact:'+989100000000'},null],
  [{loginMethod:'google',loginContact:'<b>@example.invalid'},null],
  [{loginMethod:'google',loginContact:'a\nb@example.invalid'},null],
  [{loginMethod:'unknown',loginContact:'synthetic@example.invalid'},null],
  [{},null],
 ]) assert.equal((await session(extra)).loginContact,want);
});
test('contact clears on logout and changes with verified owner without retaining previous email',async()=>{
 let owner=TEST_USER_ID;
 const api={session:async()=>({...fakeSession(owner),loginMethod:owner===TEST_USER_ID?'google':'sms',loginContact:owner===TEST_USER_ID?'synthetic@example.invalid':'+989100000000'}),logoutSSO:async()=>({logoutUrl:'https://auth.example.invalid/logout'})};
 const store=createUserAuthStore(api,{profileApi:{me:async()=>({userId:owner,displayName:'آزمایش'})}});
 await store.bootstrap();assert.equal(store.getState().loginContact,'synthetic@example.invalid');
 owner=TEST_USER_ID_2;await store.bootstrap();assert.equal(store.getState().loginContact,'+989100000000');
 await store.logout();assert.equal(store.getState().loginContact,null)
});

const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => {resolve=a; reject=b;}); return {promise,resolve,reject}; };
function fixture() {
 let response = {...fakeSession(), loginMethod:'sms', loginContact:null};
 let calls=0;
 const api={session:async()=>{calls++;return typeof response === 'function' ? response() : response;},
   logoutSSO:async()=>({logoutUrl:'https://auth.example.invalid/logout'})};
 const store=createUserAuthStore(api,{profileApi:{me:async()=>({userId:response.principalId ?? TEST_USER_ID,displayName:'آزمایش'}),profile:async()=>({userId:TEST_USER_ID,displayName:'ویرایش'})}});
 return {store,set:value=>{response=value;},calls:()=>calls};
}
for (const [label,extra,want] of [
 ['null',{loginContact:null},null], ['object',{loginContact:{}},null], ['number',{loginContact:123},null],
 ['empty',{loginContact:''},null], ['local phone',{loginContact:'09100000000'},null],
 ['short phone',{loginContact:'+98910000000'},null], ['long phone',{loginContact:'+9891000000000'},null],
 ['phone whitespace',{loginContact:'+989100000000 '},null], ['phone newline',{loginContact:'+989100000000\n'},null],
 ['arabic digits',{loginContact:'+۹۸۹۱۰۰۰۰۰۰۰۰۰'},null],
 ['email whitespace',{loginMethod:'google',loginContact:' a@example.invalid'},null],
 ['email oversized',{loginMethod:'google',loginContact:'a'.repeat(250)+'@example.invalid'},null],
 ['email trailing newline',{loginMethod:'google',loginContact:'a@example.invalid\n'},null],
 ['email missing domain',{loginMethod:'google',loginContact:'a@'},null],
 ['email display name',{loginMethod:'google',loginContact:'Name <a@example.invalid>'},null],
 ['disabled method',{loginMethod:'password',loginContact:'a@example.invalid'},null],
 ['valid email',{loginMethod:'google',loginContact:'a+tag@example.invalid'},'a+tag@example.invalid'],
]) test(`contact validation: ${label}`,async()=>assert.equal((await session({loginMethod:'sms',...extra})).loginContact,want));

test('contact retry recovers metadata without reloading profile or losing edits',async()=>{
 const f=fixture();await f.store.bootstrap();
 const profile=f.store.getState().profile;
 f.set({...fakeSession(),loginMethod:'sms',loginContact:'+989100000000'});
 await f.store.refreshLoginContact();
 assert.equal(f.store.getState().loginContact,'+989100000000');
 assert.equal(f.store.getState().profile,profile);assert.equal(f.store.getState().contactRefreshPhase,'idle');
});
test('duplicate retry requests share one in-flight request',async()=>{
 const f=fixture();await f.store.bootstrap();const pending=deferred();f.set(()=>pending.promise);
 const a=f.store.refreshLoginContact(), b=f.store.refreshLoginContact();assert.equal(a,b);
 await Promise.resolve();assert.equal(f.calls(),2);assert.equal(f.store.getState().contactRefreshPhase,'loading');
 pending.resolve(fakeSession());await a;
 assert.equal(f.store.getState().contactRefreshPhase,'missing');
});
for(const status of [0,403,429,500,503])test(`contact retry preserves profile after HTTP ${status} and can recover`,async()=>{
 const f=fixture();await f.store.bootstrap();f.set(()=>{throw Object.assign(new Error('synthetic'),{status});});
 await f.store.refreshLoginContact();assert.equal(f.store.getState().phase,'authenticated');
 assert.equal(f.store.getState().contactRefreshPhase,'error');assert.equal(f.store.getState().profile.displayName,'آزمایش');
 f.set({...fakeSession(),loginMethod:'google',loginContact:'a@example.invalid'});await f.store.refreshLoginContact();
 assert.equal(f.store.getState().loginContact,'a@example.invalid');
});
for(const response of [null,{...fakeSession(),expiresAt:'2000-01-01T00:00:00Z'}])test(`contact retry removes expired/revoked session ${response?.expiresAt ?? 'null'}`,async()=>{
 const f=fixture();await f.store.bootstrap();f.set(response);await f.store.refreshLoginContact();
 assert.equal(f.store.getState().phase,'anonymous');assert.equal(f.store.getState().loginContact,null);
});
test('401 on contact retry removes privileged UI',async()=>{
 const f=fixture();await f.store.bootstrap();f.set(()=>{throw Object.assign(new Error('synthetic'),{status:401});});
 await f.store.refreshLoginContact();assert.equal(f.store.getState().phase,'anonymous');
});
for(const action of ['logout','bootstrap','cancel','saveProfile'])test(`late contact response is discarded after ${action}`,async()=>{
 const f=fixture();await f.store.bootstrap();const pending=deferred();f.set(()=>pending.promise);
 const refresh=f.store.refreshLoginContact();await Promise.resolve();
 if(action==='bootstrap')f.set(fakeSession());
 if(action==='saveProfile')await f.store.saveProfile('ویرایش','balanced');
 else await f.store[action]();
 pending.resolve({...fakeSession(),loginMethod:'google',loginContact:'stale@example.invalid'});await refresh;
 assert.notEqual(f.store.getState().loginContact,'stale@example.invalid');
});
test('changed owner clears old profile before loading new owner and never mixes contacts',async()=>{
 const f=fixture();await f.store.bootstrap();const snapshots=[];f.store.subscribe(s=>snapshots.push(s));
 f.set({...fakeSession(TEST_USER_ID_2),loginMethod:'google',loginContact:'second@example.invalid'});
 await f.store.refreshLoginContact();
 assert.equal(f.store.getState().principalId,TEST_USER_ID_2);
 assert.equal(f.store.getState().profile.userId,TEST_USER_ID_2);
 assert.equal(f.store.getState().loginContact,'second@example.invalid');
 assert(snapshots.some(s=>s.principalId===null && s.profile===null));
 assert(!snapshots.some(s=>s.profile?.userId===TEST_USER_ID && s.loginContact==='second@example.invalid'));
});
test('anonymous retry is a no-op',async()=>{
 const f=fixture();await f.store.refreshLoginContact();assert.equal(f.calls(),0);
});

test('contact retry times out, keeps profile, and releases its timer for another attempt',async()=>{
 let hanging=false;const timers=[],cancelled=[];
 const api={session:async signal=>{
  if(!hanging)return fakeSession();
  return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Object.assign(new Error('timeout'),{name:'AbortError'})),{once:true}));
 }};
 const store=createUserAuthStore(api,{profileApi:{me:async()=>({userId:TEST_USER_ID,displayName:'آزمایش'})},
  schedule:(fn,delay)=>{const t={fn,delay};timers.push(t);return t;},unschedule:t=>cancelled.push(t)});
 await store.bootstrap();hanging=true;const pending=store.refreshLoginContact();await Promise.resolve();
 const timeout=timers.find(t=>t.delay===10000);assert(timeout);timeout.fn();await pending;
 assert.equal(store.getState().contactRefreshPhase,'error');assert.equal(store.getState().phase,'authenticated');
 assert.equal(store.getState().profile.displayName,'آزمایش');assert(cancelled.includes(timeout));
 hanging=false;await store.refreshLoginContact();assert.equal(store.getState().contactRefreshPhase,'missing');
});
test('invalid expiry on optional retry remains a recoverable metadata error',async()=>{
 const f=fixture();await f.store.bootstrap();f.set({...fakeSession(),expiresAt:'invalid'});
 await f.store.refreshLoginContact();assert.equal(f.store.getState().phase,'authenticated');
 assert.equal(f.store.getState().contactRefreshPhase,'error');
});
