/** Synthetic browser acceptance of early push permission UX; no external push or AI calls. */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { fakeSession, TEST_USER_ID } from './test-auth-fixture.mjs';

const server = await createServer({ server: { host: '127.0.0.1', port: 5193, strictPort: false, open: false } });
const key = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 9)]).toString('base64url');
const endpoint = 'https://fcm.googleapis.com/fcm/send/synthetic-intro';
const digest = createHash('sha256').update(endpoint).digest('hex');
const title = 'از نامهٔ تازه باخبرت کنیم؟';
let browser;
try {
 await server.listen();
 browser = await chromium.launch({headless:true,...(process.env.BROWSER_BIN ? {executablePath:process.env.BROWSER_BIN} : {})});
 const base = `http://127.0.0.1:${server.httpServer.address().port}`;
 const screenshots = process.env.LETTER_TEST_SCREENSHOT_DIR;
 if (screenshots) await mkdir(screenshots,{recursive:true});
 async function fixture(options = {}) {
  const { width=390, theme='light', consent=true, permission='default', available=true, registered=false, deny=false, supported=true, complete=true, registrationFail=false, firstHome=false } = options;
  const context = await browser.newContext({viewport:{width,height:844},locale:'fa-IR',reducedMotion:'reduce'});
  await context.addInitScript(({key,endpoint,permission,deny,supported,registered,theme,firstHome,owner}) => {
   localStorage.setItem('theia-theme',theme);
   if (!firstHome) localStorage.setItem(`hamrah:home-tour:v1:${owner}`, 'seen');
   const notification={permission};
   Object.defineProperty(window,'Notification',{value:notification,configurable:true});
   Object.defineProperty(window,'PushManager',{value:supported ? function(){} : undefined,configurable:true});
   window.pushCalls={subscribe:0,gesture:false};
   const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
   let sub=registered ? makeSub() : null;
   function makeSub(){return {endpoint,options:{applicationServerKey:bytes.buffer},unsubscribe:async()=>{sub=null;return true;}};}
   const reg={active:{scriptURL:location.origin+'/letter-push-sw.js'},pushManager:{
    getSubscription:async()=>sub,
    subscribe:()=>{
     window.pushCalls.subscribe++;window.pushCalls.gesture=navigator.userActivation.isActive;
     if(deny){notification.permission='denied';return Promise.reject(new DOMException('Denied','NotAllowedError'));}
     notification.permission='granted';sub=makeSub();return Promise.resolve(sub);
    },
   }};
   Object.defineProperty(navigator,'serviceWorker',{value:{getRegistration:async()=>reg,ready:Promise.resolve(reg)},configurable:true});
  },{key,endpoint,permission,deny,supported,registered,theme,firstHome,owner:TEST_USER_ID});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  const stats={reads:0,puts:0,deletes:0,registered,errors:[]};
  page.on('pageerror',e=>stats.errors.push(e.message));
  await page.route(/\/(auth\/user|api\/v1)\//,async route=>{
   const req=route.request(),path=new URL(req.url()).pathname,method=req.method();let body;
   try {
    if(['PUT','PATCH','DELETE','POST'].includes(method))assert.ok(req.headers()['x-csrf-token']);
    if(path==='/auth/user/session')body=fakeSession();
    else if(path==='/auth/user/methods')body={methods:['sms']};
    else if(path==='/api/v1/me')body={userId:TEST_USER_ID,displayName:'آوا',conversationStyle:'balanced',onboardingCompletedAt:complete?'2026-12-03T12:00:00Z':null};
    else if(path==='/api/v1/me/onboarding-progress')body={flowVersion:'hamrah-v2',furthestStep:25};
    else if(path==='/api/v1/me/ai/controls')body={allowedConsentKeys:['personalized_letters'],consent:{personalized_letters:consent}};
    else if(path==='/api/v1/me/letter-push'){
     if(method==='GET')stats.reads++;
     else if(method==='PUT'){stats.puts++;assert.deepEqual(req.postDataJSON(),{endpoint,publicKey:key});if(registrationFail)return route.fulfill({status:503,json:{code:'SYNTHETIC_PUSH_UNAVAILABLE'}});stats.registered=true;}
     else if(method==='DELETE'){stats.deletes++;stats.registered=false;return route.fulfill({status:204});}
     else throw Error('Unexpected push mutation');
     body={available,registered:stats.registered,...(available?{publicKey:key}:{}),...(stats.registered?{endpointDigest:digest}:{})};
    } else if(path==='/api/v1/me/letters')body={items:[],nextCursor:null,unreadCount:0};
    else if(['/api/v1/me/bookmarks','/api/v1/me/mood-checkins','/api/v1/conversations'].includes(path))body={items:[]};
    else throw Error(`Unexpected request ${method} ${path}`);
    return route.fulfill({json:body});
   }catch(e){stats.errors.push(e.message);return route.fulfill({status:500,json:{code:'SYNTHETIC_FIXTURE_FAILURE'}});}
  });
  await page.goto(`${base}/#/home`);
  return {page,context,stats};
 }
 {
  const {page,context,stats}=await fixture({firstHome:true});
  try {
   const tour=page.locator('.ht[role="dialog"]');
   const dialog=page.getByRole('dialog',{name:title});
   await tour.waitFor();
   assert.equal(await dialog.count(),0);
   assert.equal(stats.reads,0);
   await tour.getByRole('button',{name:'رد کردن',exact:true}).click();
   await tour.waitFor({state:'detached'});
   await dialog.waitFor();
   assert.equal(stats.puts,0);
   assert.equal(await page.evaluate(()=>window.pushCalls.subscribe),0);
   assert.deepEqual(stats.errors,[]);
   console.log('PASS first Home: tour precedes optional push invitation');
  }finally{await context.close();}
 }
 for(const [width,theme] of [[360,'light'],[390,'dark'],[430,'light'],[1280,'light']]){
  const {page,context,stats}=await fixture({width,theme});
  try{
   const dialog=page.getByRole('dialog',{name:title});await dialog.waitFor();
   assert.equal(await page.evaluate(()=>window.pushCalls.subscribe),0);
   assert.equal(stats.puts,0);
   assert.equal(await dialog.evaluate(el=>el.contains(document.activeElement)),true);
   assert.equal(await dialog.locator('.bottom-sheet-panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   if(screenshots)await page.screenshot({path:`${screenshots}/${width}-${theme}-push-intro.png`});
   await page.getByRole('button',{name:'فعلاً نه',exact:true}).click();await dialog.waitFor({state:'detached'});
   await page.reload();await page.getByRole('button',{name:'شروع گفت‌وگوی تازه'}).waitFor();
   assert.equal(await dialog.count(),0);assert.equal(stats.puts,0);
   await page.locator('.home-letter-link').click();await page.getByRole('button',{name:'تنظیمات نامه‌ها'}).click();
   await page.getByRole('switch',{name:'اعلان نامه‌های جدید'}).waitFor();
   assert.deepEqual(stats.errors,[]);
   console.log(`PASS ${width}/${theme}: optional offer, no native prompt on load, Later persists, manual settings available`);
  }finally{await context.close();}
 }
 for(const deny of [false,true]){
  const {page,context,stats}=await fixture({deny});
  try{
   const dialog=page.getByRole('dialog',{name:title});await dialog.waitFor();
   await page.getByRole('button',{name:'فعال‌کردن اعلان‌ها',exact:true}).click();await dialog.waitFor({state:'detached'});
   assert.deepEqual(await page.evaluate(()=>window.pushCalls),{subscribe:1,gesture:true});
   assert.equal(stats.puts,deny?0:1);assert.equal(stats.registered,!deny);
   await page.reload();await page.getByRole('button',{name:'شروع گفت‌وگوی تازه'}).waitFor();assert.equal(await dialog.count(),0);
   if(!deny){
    await page.locator('.home-letter-link').click();await page.getByRole('button',{name:'تنظیمات نامه‌ها'}).click();
    const toggle=page.getByRole('switch',{name:'اعلان نامه‌های جدید'});await toggle.waitFor();await page.waitForFunction(()=>document.querySelectorAll('.letter-setting-switch input')[1]?.checked===true);
    await toggle.click();await page.waitForFunction(()=>document.querySelectorAll('.letter-setting-switch input')[1]?.checked===false);
    assert.equal(stats.deletes,1);
    await page.goto(`${base}/#/home`);assert.equal(await dialog.count(),0);assert.equal(stats.puts,1);
   }
   assert.deepEqual(stats.errors,[]);console.log(`PASS browser permission ${deny?'denied':'allowed'}: user gesture, honest subscription and no repeat/automatic re-enrolment`);
  }finally{await context.close();}
 }
 for (const close of ['escape','button']) {
  const {page,context}=await fixture();
  try {
   const dialog=page.getByRole('dialog',{name:title});await dialog.waitFor();
   if(close==='escape')await page.keyboard.press('Escape');
   else await dialog.getByRole('button',{name:'بستن',exact:true}).click();
   await dialog.waitFor({state:'detached'});await page.reload();await page.getByRole('button',{name:'شروع گفت‌وگوی تازه'}).waitFor();
   assert.equal(await dialog.count(),0);console.log('PASS invitation dismissal persists:',close);
  }finally{await context.close();}
 }
 {
  const {page,context,stats}=await fixture({registrationFail:true});
  try {
   const dialog=page.getByRole('dialog',{name:title});await dialog.waitFor();
   await page.getByRole('button',{name:'فعال‌کردن اعلان‌ها',exact:true}).click();
   await page.getByRole('alert').waitFor();assert.equal(stats.registered,false);assert.equal(stats.puts,1);
   assert.equal(await dialog.isVisible(),true);assert.deepEqual(stats.errors,[]);
   console.log('PASS registration failure: no false success, retry and dismissal remain available');
  }finally{await context.close();}
 }
 for(const options of [{permission:'denied'},{supported:false},{consent:false},{available:false},{registered:true,permission:'granted'},{complete:false}]){
  const {page,context,stats}=await fixture(options);
  try{
   await page.waitForFunction(()=>document.querySelector('main'));
   if(options.available===false||options.registered)await page.waitForFunction(()=>document.querySelector('.home-screen'));
   await page.waitForTimeout(300);
   assert.equal(await page.getByRole('dialog',{name:title}).count(),0);
   assert.equal(await page.evaluate(()=>window.pushCalls.subscribe),0);assert.equal(stats.puts,0);assert.deepEqual(stats.errors,[]);
   console.log('PASS suppress invitation:',JSON.stringify(options));
  }finally{await context.close();}
 }
}finally{await browser?.close();await server.close();}
