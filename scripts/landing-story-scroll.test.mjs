import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  storyTimeToScroll, explicitScrollDuration, storyScrollEase,
  PROLOGUE_HERO_HOLD, PROLOGUE_WHY_START, PROLOGUE_WHY_STEP,
  PROLOGUE_WHY_EXIT, PROLOGUE_OPENING, PROLOGUE_STOPS,
  PROLOGUE_RESOLVE_START, PROLOGUE_RESOLVE_RETRACT,
  MESSAGE_STARTS, MESSAGE_STOPS, CONVERSATION_SPAN, CONVERSATION_EXIT,
  conversationStopTime, DIFF_PHASES, DIFF_STOPS,
  topicStopX, topicDrawProgress, topicLineProgress,
  buildTopicScrollPlan, topicXAtScroll, topicScrollAtX, TOPIC_SLOW_SPEED
} from '../src/landing/lib/story-stops.js';
import { ART } from '../src/landing/lib/art.js';
import { HERO, WHY, WHY_RESOLVE, TOPICS } from '../src/landing/content/site.js';

const source = path => readFileSync(new URL('../src/landing/' + path, import.meta.url), 'utf8');
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, `${a} != ${b}`);

test('no custom wheel, touch, keyboard interception or automatic destination remains', () => {
  const smooth = source('components/SmoothScroll.jsx');
  const motion = source('lib/motion.js');
  for (const name of ['story-input.js','story-navigation.js'])
    assert.equal(existsSync(new URL('../src/landing/lib/' + name, import.meta.url)), false);
  assert.doesNotMatch(smooth, /preventDefault|installStoryNavigation|touchmove|keydown|wheelConsumed/);
  assert.match(smooth, /syncTouch:\s*false/);
  assert.match(smooth, /smoothWheel:\s*true/);
  assert.doesNotMatch(motion, /storyNavigator|lock:\s*true/);
  assert.doesNotMatch(source('integration.css'), /story-navigation-ready|touch-action:\s*pan-x/);
});

test('hero is immediately visible and the first morph responds from the beginning', () => {
  assert.ok(PROLOGUE_HERO_HOLD >= 0.65);
  const opening = PROLOGUE_OPENING;
  assert.ok(opening.calmEnd > PROLOGUE_HERO_HOLD);
  assert.ok(opening.calmEnd < opening.firstWhyEnd);
  const words = HERO.lines.flatMap(line => line.split(' ')).length;
  assert.ok(opening.heroExitStart + opening.heroExitDuration + opening.heroExitStagger * (words - 1) <= PROLOGUE_WHY_START);
  const src = source('components/Prologue.jsx');
  assert.match(src, /gsap\.set\(heroWords, \{ yPercent: 0, opacity: 1 \}\)/);
  assert.match(src, /pos: 1, duration: opening.calmEnd, ease: "none" \}, 0\)/);
  assert.match(src, /ref=\{heroInnerRef\} className="hero-inner"/);
  assert.match(src, /const heroInner = heroInnerRef\.current/);
  assert.match(src, /tl\.fromTo\(heroInner, \{ y: 0 \}/);
  assert.match(source('design.css'), /height: 840svh/);
  // The hero remains readable while its illustration starts to move.
  const duration = PROLOGUE_RESOLVE_START + 2.5;
  assert.ok(7.4 * opening.heroExitStart / duration >= 0.4);
});

test('each WHY has a readable moving interval after all text and line morphs finish', () => {
  WHY.forEach((why,i) => {
    const words = `${why.text} ${why.em}`.split(' ').length;
    const start = PROLOGUE_WHY_START + i * PROLOGUE_WHY_STEP;
    const ready = Math.max(start + .60 + .045 * (words - 1), i === 0 ? PROLOGUE_OPENING.firstWhyEnd : start + .75);
    const exit = start + PROLOGUE_WHY_EXIT;
    assert.ok(exit - ready >= .45, `WHY ${i}: ${exit-ready}`);
    assert.ok(PROLOGUE_STOPS[i] >= ready && PROLOGUE_STOPS[i] < exit);
  });
});

test('resolve remains readable before line retraction', () => {
  const words = Object.values(WHY_RESOLVE).join(' ').split(' ').length;
  const ready = .1 + .5 + .035 * (words-1);
  assert.ok(PROLOGUE_RESOLVE_RETRACT - ready >= .45);
  assert.ok(PROLOGUE_STOPS[4] > PROLOGUE_RESOLVE_START + ready);
  assert.ok(PROLOGUE_STOPS[4] < PROLOGUE_RESOLVE_START + PROLOGUE_RESOLVE_RETRACT);
});

test('every conversation message has an interval after reveal/list movement completes', () => {
  for (let i=0;i<MESSAGE_STARTS.length;i++) {
    const ready = MESSAGE_STARTS[i] + .26;
    const exit = MESSAGE_STARTS[i+1] ?? CONVERSATION_EXIT;
    assert.ok(exit-ready >= .12, `message ${i} hold ${exit-ready}`);
    assert.ok(MESSAGE_STOPS[i] >= ready && MESSAGE_STOPS[i] < exit);
    near(conversationStopTime(2,i), 2*CONVERSATION_SPAN + MESSAGE_STOPS[i]);
  }
  assert.ok(CONVERSATION_SPAN > CONVERSATION_EXIT);
  assert.match(source('components/Conversation.jsx'), /SPAN \* CONVERSATION_SPAN \* 100/);
});

test('each differentiation illustration has a complete reading interval', () => {
  const p = DIFF_PHASES;
  const ready = [0,p.ringsStart+p.ringDuration+(p.ringCount-1)*p.ringStagger,p.warpStart+p.warpDuration,p.orbitStart+p.orbitDuration];
  const ends = [p.ribbonExit,p.warpStart,p.markerStart,p.end];
  ready.forEach((t,i) => {
    assert.ok(ends[i]-t >= .19);
    assert.ok(DIFF_STOPS[i] >= t && DIFF_STOPS[i] <= ends[i]);
  });
  // 600% of viewport scroll, not a time-locked transition: the clock gets
  // more than one whole viewport of travel, over 80% more than the old design.
  assert.ok(6*p.orbitDuration/p.end > 1.3);
  assert.match(source('components/Different.jsx'), /ease: "none", onUpdate: drawMarker/);
});

function geometry(viewport) {
  const intro = viewport <= 700 ? viewport : Math.min(viewport,1100);
  const width = viewport <= 700 ? .86*viewport : Math.min(.76*viewport,860);
  const tail = viewport <= 700 ? .08*viewport : Math.max(.18*viewport,(viewport-width)/2);
  const track = intro + TOPICS.length*width + tail;
  const centers = TOPICS.map((_,i) => track-intro-(i+.5)*width);
  const targets = centers.map(center => topicStopX(track,viewport,center));
  return {distance:track-viewport,targets};
}

test('horizontal topics have monotone, continuous, reversible scroll mapping at six widths', () => {
  for (const [width,height] of [[320,568],[390,844],[700,900],[768,1024],[1440,900],[2560,1440]]) {
    const {distance,targets} = geometry(width);
    const plan = buildTopicScrollPlan(distance,targets,height,width);
    near(topicXAtScroll(plan,0),0);
    near(topicXAtScroll(plan,plan.scrollDistance),distance);
    assert.ok(plan.scrollDistance > distance*.9);
    let last = 0;
    for (let i=0;i<=500;i++) {
      const x=topicXAtScroll(plan,plan.scrollDistance*i/500);
      if (i > 0) assert.ok(x > last, `flat progress at ${width}/${i}`);
      last=x;
    }
    for (const zone of plan.zones) {
      const x = zone.center;
      const y = topicScrollAtX(plan,x);
      assert.ok(Math.abs(topicXAtScroll(plan,y)-x) < 1e-5);
      // Near a reading center, dx/dscroll is positive and about 35% of
      // normal. At the edges the slope smoothly rejoins normal travel.
      const delta = Math.min(0.01,zone.radius/100);
      const a = Math.max(0,x-delta), b = Math.min(distance,x+delta);
      const speed = (b-a)/(topicScrollAtX(plan,b)-topicScrollAtX(plan,a));
      assert.ok(Math.abs(speed*0.9 - TOPIC_SLOW_SPEED) < .001);
      for (const edge of [x-zone.radius,x+zone.radius]) {
        if (edge <= delta || edge >= distance-delta) continue;
        const left = (topicScrollAtX(plan,edge)-topicScrollAtX(plan,edge-delta))/delta;
        const right = (topicScrollAtX(plan,edge+delta)-topicScrollAtX(plan,edge))/delta;
        assert.ok(Math.abs(left-right)<.001);
      }
    }
    // Reverse navigation evaluates the same positions, without state or queues.
    const positions=Array.from({length:31},(_,i)=>plan.scrollDistance*i/30);
    const forward=positions.map(y=>topicXAtScroll(plan,y));
    assert.deepEqual([...positions].reverse().map(y=>topicXAtScroll(plan,y)), [...forward].reverse());
  }
});

test('each topic has a complete SVG while travelling near and beyond its reading center', () => {
  for (const [width,height] of [[320,568],[390,844],[700,900],[768,1024],[1440,900],[2560,1440]]) {
    const {distance,targets} = geometry(width);
    const plan=buildTopicScrollPlan(distance,targets,height,width);
    targets.forEach((target,i)=>{
      const from=Math.max(0,target-width*.10);
      const to=Math.min(distance,target+width*.10);
      for (const frac of [0,.5,1]) {
        const x=from+(to-from)*frac;
        const progress=topicDrawProgress(x-.25,target,width);
        near(progress,1);
        for (const line of ART[TOPICS[i].key].paths) near(topicLineProgress(progress,line.lag),1);
      }
      assert.ok(topicScrollAtX(plan,to)>topicScrollAtX(plan,from));
    });
  }
});

test('horizontal plan handles duplicate/clamped/zero-width destinations and resize', () => {
  const plan=buildTopicScrollPlan(200,[0,100,100,300,-40,NaN],800);
  assert.equal(plan.zones.length,3);
  near(topicXAtScroll(plan,Infinity),200);
  near(topicXAtScroll(plan,-10),0);
  const zero=buildTopicScrollPlan(0,[0,0],800);
  near(topicXAtScroll(zero,zero.scrollDistance/2),0);
  const resized=buildTopicScrollPlan(400,[100,200,300,400],600);
  near(topicXAtScroll(resized,resized.scrollDistance),400);
  assert.match(source('components/Topics.jsx'), /invalidateOnRefresh: true/);
});

test('explicit button navigation is still smooth and interruptible', () => {
  assert.equal(explicitScrollDuration(0,800,800),2.4);
  assert.equal(explicitScrollDuration(800,20000,800),2.8);
  near(storyScrollEase(0),0);near(storyScrollEase(.5),.5);near(storyScrollEase(1),1);
  near(storyTimeToScroll({start:100,end:900,animation:{duration:()=>4}},2),500);
  assert.match(source('components/Prologue.jsx'), /scrollToTarget\(cueAt.current\(\)\)/);
  assert.match(source('components/Conversation.jsx'), /scrollToTarget\(storyTimeToScroll/);
  assert.match(source('lib/motion.js'), /lock: false/);
});

test('FAQ and reduced-motion layout retain ordinary scroll and no forced stops', () => {
  const faq=source('components/Faq.jsx');
  assert.doesNotMatch(faq,/pin:\s*true|scrollToTarget|preventDefault/);
  assert.match(faq,/aria-expanded/);
  const css=source('design.css');
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css,/\.pin-wrap,\s*\.topics\s*\{\s*height: auto !important/);
  assert.match(css,/\.topics__track \{ flex-direction: column/);
});


test('pinned reading scenes retain real scroll-linked motion instead of empty hold tweens', () => {
  for (const [file,pattern] of [
    ['Prologue.jsx', /fromTo\(item, \{ y: 12 \}, \{ y: -22/],
    ['WhatIs.jsx', /fromTo\("\.what__text", \{ y: 8 \}, \{ y: -28/],
    ['Conversation.jsx', /fromTo\(conv, \{ y: 8 \}, \{ y: -22/],
    ['Different.jsx', /fromTo\("\.diff__stage", \{ y: 12 \}, \{ y: -30/],
    ['Finale.jsx', /fromTo\("\.finale__body", \{ y: 12 \}, \{ y: -20/]
  ]) {
    const src = source('components/'+file);
    assert.match(src,pattern);
    assert.doesNotMatch(src,/\.to\(\{\}, \{ duration:/);
    assert.match(src,/scrub: true/);
  }
});
