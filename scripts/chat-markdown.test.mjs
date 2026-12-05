import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ChatMarkdown from '../src/components/ChatMarkdown.js';

const render = text => renderToStaticMarkup(createElement(ChatMarkdown, { text }));

test('Persian emphasis, paragraphs, lists and code render as Markdown', () => {
  const html = render('این **مهمه** و *برجسته* است.\nخط بعد\n\n- مورد اول\n- مورد دوم\n\n`**متن کد**`');
  assert.match(html, /<strong>مهمه<\/strong>/);
  assert.match(html, /<em>برجسته<\/em>/);
  assert.match(html, /است\.\nخط بعد/);
  assert.match(html, /<ul>\s*<li>مورد اول<\/li>/);
  assert.match(html, /<code>\*\*متن کد\*\*<\/code>/);
});

test('escaped markers and raw HTML cannot become executable markup', () => {
  const html = render('\\*نشانگر\\*\n\n<img src=x onerror="alert(1)">\n\n<script>alert(1)</script>');
  assert.match(html, /\*نشانگر\*/);
  assert.doesNotMatch(html, /<img|<script|onerror=|<em>/);
});

test('only safe external links are active and images do not make tracking requests', () => {
  const html = render('[خوب](https://example.com) [خطر](javascript:alert%281%29) [مسیر](#/menu) ![جایگزین](https://example.com/tracker.png)');
  assert.match(html, /href="https:\/\/example.com" target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /javascript:|href="#|<img|tracker.png/);
  assert.match(html, /جایگزین/);
});
