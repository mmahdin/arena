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
