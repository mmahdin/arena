/** Built app; synthetic session fixtures, no real authentication. */
import assert from 'node:assert/strict';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID, TEST_USER_ID_2 } from './test-auth-fixture.mjs';
await build({logLevel:'warn'});
const server=await preview({preview:{host:'127.0.0.1',port:5193,strictPort:false,open:false}});
const base=`http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.BROWSER_BIN?{executablePath:process.env.BROWSER_BIN}:{})});
 for(const width of [320,360,390,430,1280])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:width===360?640:844},locale:'fa-IR',reducedMotion:'reduce'});
  try {
   const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));
   await context.addInitScript(theme=>localStorage.setItem('theia-theme',theme),theme);
   let current={...fakeSession(),loginMethod:'sms',loginContact:'+989100000000'},status=200, sessionDelay=null;
   await page.route(/\/(auth\/user|api\/v1)\//,async route=>{
    const path=new URL(route.request().url()).pathname;requests.push(path);
    if(path==='/auth/user/session' && sessionDelay)await sessionDelay;
    if(path==='/auth/user/session')return route.fulfill({status,json:status===200?current:{code:'SESSION_REVOKED'}});
    let body;
    if(path==='/auth/user/methods')body={methods:['sms','google']};
    else if(path==='/api/v1/me')body={userId:current.principalId,displayName:'آزمایش',conversationStyle:'balanced',onboardingCompletedAt:'2026-12-03T00:00:00Z'};
    else if(path==='/api/v1/me/payments')body={ownerId:current.principalId,offer:{version:'synthetic'},items:[]};
    else if(path==='/api/v1/me/ai/controls')body={allowedConsentKeys:['personalized_letters'],consent:{personalized_letters:false}};
    else if(path==='/api/v1/me/privacy-preferences')body={moodInChatEnabled:true};
    else if(['/api/v1/me/letters','/api/v1/me/bookmarks','/api/v1/me/mood-checkins'].includes(path))body={items:[]};
    else throw new Error('Unexpected request '+path);
    return route.fulfill({json:body});
   });
   await page.goto(base+'/#/settings');
   const contact=page.locator('.settings-login-row');
   await contact.getByText('+989100000000',{exact:true}).waitFor();
   assert.equal(await contact.locator('dt').textContent(),'شماره موبایل');
   assert.equal(await contact.locator('input,button,a').count(),0,'Contact must be read only');
   assert.equal(await page.getByText(/اتصال حساب/).count(),0);
   assert.equal(await page.locator('.settings-google-link').count(),0);
   const email='synthetic.'+'long'.repeat(35)+'@example.invalid';
   current={...fakeSession(TEST_USER_ID_2),loginMethod:'google',loginContact:email};
   await page.reload();await contact.getByText(email,{exact:true}).waitFor();
   assert.equal(await contact.locator('dt').textContent(),'ایمیل');
   assert.equal(await page.getByText('+989100000000',{exact:true}).count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const overflow=await contact.evaluate(el=>el.scrollWidth>el.clientWidth);assert.equal(overflow,false,'Long email overflow');
   if(width===390)await page.screenshot({path:`/tmp/login-contact-${theme}.png`,fullPage:true});
   current=fakeSession(TEST_USER_ID);await page.reload();
   await page.getByText('اطلاعات تماس حساب فعلاً در دسترس نیست.',{exact:true}).waitFor();
   assert.equal(await contact.count(),0);
   const retry=page.getByRole('button',{name:'تلاش دوباره',exact:true});
   const name=page.getByRole('textbox',{name:'اسم نمایشی'});
   await name.fill('اسم ویرایش‌نشده');
   await retry.click();
   await page.getByText('اطلاعات تماس در نشست فعلی ثبت نشده. برای دیدنش می‌تونی از حسابت خارج بشی و با همون روش قبلی دوباره وارد شی.').waitFor();
   assert.equal(await name.inputValue(),'اسم ویرایش‌نشده');
   for(const failure of [503,429]){
    status=failure;await retry.click();
    await page.getByText('اطلاعات تماس دریافت نشد. دوباره تلاش کن.').waitFor();
    assert.equal(await name.inputValue(),'اسم ویرایش‌نشده');
    assert.equal(await page.locator('.settings-screen').isVisible(),true);
   }
   status=200;
   let release;sessionDelay=new Promise(resolve=>{release=resolve;});
   const before=requests.filter(p=>p==='/auth/user/session').length;
   await retry.click();await page.getByText('در حال دریافت اطلاعات تماس…').waitFor();
   assert.equal(await retry.isDisabled(),true);
   await retry.evaluate(el=>el.click());
   current={...fakeSession(TEST_USER_ID),loginMethod:'sms',loginContact:'+989100000000'};
   release();sessionDelay=null;
   await contact.getByText('+989100000000',{exact:true}).waitFor();
   assert.equal(requests.filter(p=>p==='/auth/user/session').length,before+1);
   assert.equal(await name.inputValue(),'اسم ویرایش‌نشده');
   // Missing/invalid display data must never break authenticated Settings.
   for(const invalid of [null,{},'09100000000','+989100000000\n']){
    current={...fakeSession(),loginMethod:'sms',loginContact:invalid};await page.reload();
    await retry.waitFor();assert.equal(await contact.count(),0);
   }
   // A retry discovering a cookie owner switch must remount the correct profile.
   current={...fakeSession(TEST_USER_ID_2),loginMethod:'google',loginContact:'second@example.invalid'};
   await retry.click();await contact.getByText('second@example.invalid',{exact:true}).waitFor();
   assert.equal(await page.getByText('+989100000000',{exact:true}).count(),0);
   current=fakeSession(TEST_USER_ID_2);await page.reload();await retry.waitFor();
   status=401;await retry.click();
   await page.getByRole('button',{name:'ادامه با Google',exact:true}).waitFor();
   status=401;await page.reload();
   await page.getByRole('button',{name:'ادامه با Google',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'ادامه با شماره موبایل',exact:true}).isVisible(),true);
   assert.equal(await page.locator('.settings-screen').count(),0);
   assert.equal(requests.some(p=>p.includes('/link/')),false);assert.deepEqual(errors,[]);
   console.log(`PASS ${width}px ${theme}: SMS/Google, long email, missing/invalid data, retry, outages, duplicate clicks, draft preservation, owner switch, revocation`);
  }finally{await context.close();}
 }
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
