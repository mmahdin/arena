/** Production UI, synthetic users only; no real authentication or account deletion. */
import assert from 'node:assert/strict';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';
await build({ logLevel: 'warn' });
const server = await preview({ preview: { host: '127.0.0.1', port: 5188, strictPort: false, open: false } });
const base = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.BROWSER_BIN ? {executablePath:process.env.BROWSER_BIN}: {})});
 for (const [width,status] of [[360,204],[390,202],[430,503],[1280,204]]) {
  const context=await browser.newContext({viewport:{width,height:width===360?640:844},locale:'fa-IR',reducedMotion:'reduce'});
  try {
   const page=await context.newPage(); page.setDefaultTimeout(10000);
   const errors=[];page.on('pageerror', e=>errors.push(e.message));
   let calls=0,revoked=false,replyStatus=status,release;
   await page.addInitScript(({owner,width})=>{localStorage.setItem('hamrah:letter-seen:v1:'+owner,'["synthetic"]');localStorage.setItem('hamrah:letter-seen:v1:other','["keep"]');localStorage.setItem('theia-theme',width===390?'dark':'light');},{owner:TEST_USER_ID,width});
   await page.route(/\/(auth\/user|api\/v1)\//,async route=>{
    const request=route.request(),path=new URL(request.url()).pathname;let body;
    if(path==='/auth/user/session') return route.fulfill({status:revoked?401:200,json:revoked?{code:'SESSION_REVOKED'}:fakeSession()});
    if(path==='/auth/user/methods') body={methods:['sms']};
    else if(path==='/api/v1/me' && request.method()==='DELETE') {
     assert.equal(request.headers()['x-csrf-token'],fakeSession().csrfToken);
     assert.equal(request.postData(),null);calls++;
     await new Promise(resolve=>{release=resolve;});
     if(replyStatus!==503)revoked=true;
     return route.fulfill(replyStatus===204?{status:204,body:''}:{status:replyStatus,json:replyStatus===202?{status:'pending'}:{code:'ACCOUNT_ERASURE_UNAVAILABLE'}});
    } else if(path==='/api/v1/me')body={userId:TEST_USER_ID,displayName:'آزمایش',conversationStyle:'balanced',onboardingCompletedAt:'2026-12-03T00:00:00Z'};
    else if(path==='/api/v1/me/payments')body={ownerId:TEST_USER_ID,offer:null,items:[]};
    else if(path==='/api/v1/me/ai/controls')body={allowedConsentKeys:['personalized_letters'],consent:{personalized_letters:false}};
    else if(path==='/api/v1/me/privacy-preferences')body={moodInChatEnabled:true};
    else if(['/api/v1/me/letters','/api/v1/me/bookmarks','/api/v1/me/mood-checkins'].includes(path))body={items:[]};
    else throw new Error('Unexpected synthetic request '+request.method()+' '+path);
    await route.fulfill({json:body});
   });
   await page.goto(base+'/#/settings');
   const open=page.getByRole('button',{name:'حذف دائمی حساب',exact:true});
   await open.click();
   await page.getByRole('button',{name:'انصراف',exact:true}).click();assert.equal(calls,0);
   await open.click();
   const dialog=page.getByRole('dialog',{name:'حسابت برای همیشه حذف بشه؟',exact:true});
   assert.equal(await dialog.locator('p').textContent(),'با حذف حساب، همه داده‌هات برای همیشه پاک می‌شن و امکان برگردوندن‌شون وجود نداره.');
   await page.screenshot({path:`/tmp/theia-account-erasure-${width}.png`});
   const confirm=dialog.getByRole('button',{name:'حذف دائمی حساب',exact:true});
   await confirm.click();
   await page.waitForFunction(()=>!!document.querySelector('.account-erasure-confirm:disabled'));
   assert.equal(await page.getByRole('button',{name:'انصراف',exact:true}).isDisabled(),true);
   await page.waitForTimeout(100);assert.equal(calls,1);release();
   if(status===503){
    await page.getByRole('alert').filter({hasText:'نتیجهٔ حذف مشخص نشد. اتصالت رو بررسی کن و دوباره تلاش کن.'}).waitFor();
    assert.ok(await page.evaluate(owner=>localStorage.getItem('hamrah:letter-seen:v1:'+owner),TEST_USER_ID));
    replyStatus=204;await confirm.click();await page.waitForTimeout(100);assert.equal(calls,2);release();
   }
   await page.getByRole('button',{name:'ادامه با شماره موبایل',exact:true}).waitFor();
   await page.getByRole('status').filter({hasText:status===202
    ? 'حذف حساب و داده‌هات در حال انجامه. از حسابت خارج شدی.'
    : 'حسابت برای همیشه حذف شد.'}).waitFor();
   assert.equal(await page.evaluate(owner=>localStorage.getItem('hamrah:letter-seen:v1:'+owner),TEST_USER_ID),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem('hamrah:letter-seen:v1:other')),'["keep"]');
   assert.equal(await page.locator('.settings-screen').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.deepEqual(errors,[]);console.log(`PASS ${width}px: cancel, CSRF, duplicate guard, ${status}${status===503?' and retry':''}, owned storage cleanup`);
  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
