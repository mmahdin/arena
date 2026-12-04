/** Local browser regression with synthetic HTTP responses; not live BFF/LLM acceptance. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 5191, strictPort: false, open: false } });
let browser;
const id = n => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, '0')}`;
const event = (name, value) => `event: ${name}\ndata: ${JSON.stringify(value)}\n\n`;
const timestamp = '2026-11-30T12:00:00Z';
const entry = { id: id(3), title: 'گفت‌وگوی آزمایشی', createdAt: timestamp, updatedAt: timestamp };
const message = 'می‌خوام درباره این موضوع بیشتر حرف بزنم.';
const reply = 'از کدام بخش دوست داری شروع کنیم؟';

try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_BIN ? { executablePath: process.env.BROWSER_BIN } : {}) });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  const screenshots = process.env.LETTER_TEST_SCREENSHOT_DIR;
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const [width, theme] of [[360, 'light'], [390, 'dark'], [430, 'light'], [1280, 'light']]) {
    const contexts = [];
    const errors = [];
    const letters = [1,2].map(n => ({ id: id(n), kind: 'personalized', title: `نامه آزمایشی ${n}`,
      paragraphs: ['این متن فقط یک نمونه ساختگی برای آزمون رابط نامه است.'], createdAt: n===1 ? timestamp : '2026-11-27T12:00:00Z',
      sourceConversationIds: [id(4)], readAt: null, feedback: null, feedbackAt: null }));
    let consent = true, created = false, submitted = null, readWrites = 0, feedbackWrites = 0, pushReads = 0;
    const controls = () => ({ allowedConsentKeys: ['personalized_letters'], consent: { personalized_letters: consent } });
    const setup = async () => {
      const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'fa-IR', reducedMotion: 'reduce' });
      contexts.push(context);
      await context.addInitScript(({theme, owner}) => {
        localStorage.setItem('theia-theme', theme);
        localStorage.setItem(`hamrah:home-tour:v1:${owner}`, 'seen');
      }, {theme, owner: TEST_USER_ID});
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/\/(auth\/user|api\/v1)\//, async route => {
        const req = route.request(), url = new URL(req.url()), path = url.pathname, method = req.method();
        let body;
        try {
          if (['POST','PATCH','PUT','DELETE'].includes(method)) assert.ok(req.headers()['x-csrf-token']);
          if (path === '/auth/user/session') body = fakeSession();
          else if (path === '/auth/user/methods') body = { methods: ['sms'] };
          else if (path === '/api/v1/me') body = { userId: TEST_USER_ID, displayName: 'آوا', conversationStyle: 'balanced', onboardingCompletedAt: timestamp };
          else if (path === '/api/v1/me/onboarding-progress') body = { flowVersion: 'hamrah-v2', furthestStep: 25 };
          else if (['/api/v1/me/bookmarks','/api/v1/me/mood-checkins'].includes(path)) body = { items: [] };
          else if (path === '/api/v1/me/letter-push') { assert.equal(method, 'GET'); pushReads++; body = { available: false, registered: false }; }
          else if (path === '/api/v1/me/ai/controls') {
            if (method === 'PATCH') {
              const payload = req.postDataJSON();
              assert.match(payload.operationId,/^[0-9a-f-]{36}$/i);
              assert.equal(typeof payload.consent.personalized_letters,'boolean');
              consent = payload.consent.personalized_letters;
            } else assert.equal(method,'GET');
            body = controls();
          } else if (path === '/api/v1/me/letters') {
            assert.equal(method,'GET');
            const cursor = url.searchParams.get('cursor');
            const start = cursor ? letters.findIndex(l=>l.id===cursor)+1 : 0;
            if (cursor) assert.ok(start>0);
            const items=letters.slice(start,start+1);
            body={ items, nextCursor: start+1<letters.length ? items[0].id : null, unreadCount: letters.filter(l=>!l.readAt).length };
          } else if (path.startsWith('/api/v1/me/letters/')) {
            const [, , , , , letterId, action] = path.split('/');
            const item=letters.find(l=>l.id===letterId);
            assert.ok(item);
            if (action==='read' && method==='PUT') { readWrites++; item.readAt ||= timestamp; body=item; }
            else if (action==='feedback' && method==='PUT') { feedbackWrites++; item.feedback=req.postDataJSON().feedback; item.feedbackAt=timestamp; body=item; }
            else if (!action && method==='DELETE') { letters.splice(letters.indexOf(item),1); return route.fulfill({ status:204 }); }
            else throw new Error('unexpected letter mutation');
          } else if (path === '/api/v1/conversations') {
            if (method==='POST') { created=true; body=entry; }
            else body={items:created?[entry]:[]};
          } else if (path === `/api/v1/conversations/${entry.id}/turns/stream`) {
            submitted=req.postDataJSON();
            assert.deepEqual(Object.keys(submitted).sort(),['clientTurnId','letterId','message']);
            assert.equal(submitted.letterId,id(1)); assert.equal(submitted.message,message);
            return route.fulfill({ contentType:'text/event-stream', body:event('delta',{text:reply})+event('done',{turnId:id(5),userMessageId:id(6),assistantMessageId:id(7),status:'completed',degraded:false,text:reply}) });
          } else if (path === `/api/v1/conversations/${entry.id}/messages`) {
            body={items:submitted?[{id:id(6),role:'user',content:message,createdAt:timestamp,letterReference:{id:id(1),title:'نامه آزمایشی 1'}},{id:id(7),role:'assistant',content:reply,createdAt:timestamp}]:[]};
          } else throw new Error(`unexpected fixture request ${method} ${path}`);
          await route.fulfill({json:body});
        } catch (error) { errors.push(error.message); await route.fulfill({ status:500, json:{code:'SYNTHETIC_FIXTURE_FAILURE'} }); }
      });
      return page;
    };
    try {
      const page = await setup();
      await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/v1/me/letter-push')), page.goto(`${base}/#/home`)]);
      const homePushReads = pushReads;
      await page.locator('.home-letter-link.is-unread').click();
      const settings = p => p.getByRole('button',{name:'تنظیمات نامه‌ها'});
      const toggle=page.getByRole('switch',{name:'دریافت نامه‌های شخصی'});
      const openSettings = async p => {
        await settings(p).click();
        await p.getByRole('dialog',{name:'تنظیمات نامه‌ها'}).waitFor();
        await p.waitForFunction(()=>{ const s=document.querySelector('.letter-settings-sheet [role=switch]'); return s&&!s.disabled; });
      };
      const closeSettings = async p => {
        await p.keyboard.press('Escape');
        await p.getByRole('dialog',{name:'تنظیمات نامه‌ها'}).waitFor({state:'detached'});
        assert.equal(await settings(p).evaluate(el => el === document.activeElement),true);
      };
      await page.locator(`[data-letter-id="${id(1)}"]`).waitFor();
      assert.equal(await toggle.count(),0);
      assert.equal(pushReads,homePushReads);
      assert.equal(await settings(page).getAttribute('aria-expanded'),'false');
      if (screenshots) await page.screenshot({path:`${screenshots}/${width}-${theme}-inbox.png`});
      await openSettings(page);
      assert.ok(pushReads > 0);
      assert.equal(await page.getByRole('dialog',{name:'تنظیمات نامه‌ها'}).evaluate(el => el.contains(document.activeElement)),true);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
      if (screenshots) await page.screenshot({path:`${screenshots}/${width}-${theme}-settings.png`});
      assert.equal(await toggle.isChecked(),true);
      const pushToggle = page.getByRole('switch', { name: 'اعلان نامه‌های جدید' });
      await page.getByText('اعلان‌ها فعلاً در دسترس نیستند.', { exact: true }).waitFor();
      assert.equal(await pushToggle.isChecked(), false);
      assert.equal(await pushToggle.isDisabled(), true);
      assert.equal(await page.locator('.letter-settings-sheet .letter-setting').count(), 2);
      assert.equal(await page.locator('.letter-settings-sheet .letter-setting-switch input').count(), 2);
      assert.equal(await page.getByText(/متن نامه در اعلان نمایش داده/).count(), 0);
      const tracks = await page.locator('.letter-settings-sheet .letter-setting-track').evaluateAll(nodes => nodes.map(node => ({ width: node.offsetWidth, height: node.offsetHeight })));
      assert.deepEqual(tracks[0], tracks[1]);
      assert.equal(await page.locator('.letter-settings-sheet .bottom-sheet-panel').evaluate(panel => panel.scrollWidth <= panel.clientWidth), true);
      await closeSettings(page);
      assert.equal(await toggle.count(),0);
      await openSettings(page);
      await toggle.click();
      await page.waitForFunction(()=>document.querySelector('.letter-settings-sheet [role=switch]')?.checked===false&&!document.querySelector('.letter-settings-sheet [role=switch]')?.disabled);
      assert.equal(consent,false);
      await closeSettings(page);
      await openSettings(page);
      assert.equal(await toggle.isChecked(),false);
      await toggle.click();
      await page.waitForFunction(()=>document.querySelector('.letter-settings-sheet [role=switch]')?.checked===true&&!document.querySelector('.letter-settings-sheet [role=switch]')?.disabled);
      assert.equal(consent,true);
      await closeSettings(page);
      await page.getByRole('button',{name:'نامه‌های قدیمی‌تر'}).click();
      await page.locator(`[data-letter-id="${id(2)}"]`).waitFor();
      await page.locator(`[data-letter-id="${id(1)}"]`).click();
      const helpful=page.getByRole('button',{name:'مفید بود',exact:true});
      await helpful.click();
      await page.getByRole('button',{name:'مفید بود',exact:true,pressed:true}).waitFor();
      assert.equal(readWrites,1); assert.equal(feedbackWrites,1);
      // Independent browser storage; same server account. No LocalStorage receipt.
      const device=await setup();
      await device.goto(`${base}/#/home`);
      await device.locator('.home-letter-link.is-unread').click();
      await device.locator(`[data-letter-id="${id(1)}"]:not(.is-unread)`).waitFor();
      await openSettings(device);
      assert.equal(await device.getByRole('switch',{name:'دریافت نامه‌های شخصی'}).isChecked(),true);
      await closeSettings(device);
      await device.locator(`[data-letter-id="${id(1)}"]`).click();
      await device.getByRole('button',{name:'مفید بود',exact:true,pressed:true}).waitFor();
      assert.equal(readWrites,1);
      await device.getByRole('button',{name:'دربارهٔ این نامه حرف بزنیم'}).click();
      await device.locator('.is-composer-reference').waitFor();
      await device.getByRole('textbox',{name:'متن پیام'}).fill(message);
      await device.getByRole('button',{name:'فرستادن پیام'}).click();
      await device.getByText(reply,{exact:true}).waitFor();
      assert.equal(submitted.message,message);
      await page.getByRole('button',{name:'بازگشت به نامه‌ها'}).click();
      // A route refresh may have reset the page cursor.
      if (!(await page.locator(`[data-letter-id="${id(2)}"]`).count())) await page.getByRole('button',{name:'نامه‌های قدیمی‌تر'}).click();
      await page.locator(`[data-letter-id="${id(2)}"]`).click();
      await page.getByRole('button',{name:'حذف نامه',exact:true}).click();
      await page.getByRole('group',{name:'تأیید حذف نامه'}).getByRole('button',{name:'حذف نامه',exact:true}).click();
      await page.getByRole('heading',{name:'نامه‌های تیا'}).waitFor();
      assert.equal(letters.length,1);
      await openSettings(page);
      await page.getByRole('switch',{name:'دریافت نامه‌های شخصی'}).click();
      await page.waitForFunction(()=>document.querySelector('[role=switch]')?.checked===false&&!document.querySelector('[role=switch]')?.disabled);
      assert.equal(consent,false);
      await closeSettings(page);
      await openSettings(page);
      assert.equal(await toggle.isChecked(),false);
      await closeSettings(page);
      await page.goto(`${base}/#/home`);
      await page.getByRole('button',{name:'بازکردن نامه‌های تیا'}).waitFor();
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}px ${theme}: quiet settings, default-on and persisted opt-out, pagination, read, feedback, typed discussion, deletion`);
    } finally { for (const context of contexts) await context.close(); }
  }
} finally { await browser?.close(); await server.close(); }
