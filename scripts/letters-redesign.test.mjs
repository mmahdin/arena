import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeLetter } from '../src/features/letters/model.js';
import { isLetterReference, parseLetterReplyMessage } from '../src/features/letters/discuss.js';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
test('valid V7 one-paragraph and long drafts render without legacy size limits',()=>{
  const letter={id,kind:'personalized',title:'آگاهی',createdAt:'2026-11-04T00:00:00Z',sourceConversationIds:[id],paragraphs:['متن']};
  assert.equal(normalizeLetter(letter).paragraphs.length,1);
  assert.equal(normalizeLetter({...letter,paragraphs:Array(20).fill('م'.repeat(4000))}).paragraphs.length,20);
  assert.throws(()=>normalizeLetter({...letter,paragraphs:Array(21).fill('متن')}));
});
test('ordinary user text has no synthetic reference; references require real IDs',()=>{
  assert.deepEqual(parseLetterReplyMessage('سلام\n\nامروز چطوری؟'),{text:'سلام\n\nامروز چطوری؟',reference:null});
  assert.equal(isLetterReference({id:'invalid',title:'نامه'}),false);
  assert.equal(isLetterReference({id,title:'نامه'}),true);
});
test('composer uses compact typed reference and user-owned draft, not letter body',()=>{
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
  assert.match(app,/chatStore\.setDraft\(''\)/);
  assert.match(app,/chatStore\.send\(text, letterReply \? \{ id: letterReply\.id, title: letterReply\.title \}/);
  assert.doesNotMatch(app,/buildLetterReplyMessage/);
});
