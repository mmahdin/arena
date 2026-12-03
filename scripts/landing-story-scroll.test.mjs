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
  buildTopicScrollPlan, topicXAtScroll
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

test('hero is immediately visible and its first animation starts after a real hold', () => {
  assert.ok(PROLOGUE_HERO_HOLD >= 0.65);
  const opening = PROLOGUE_OPENING;
  assert.ok(opening.calmEnd > PROLOGUE_HERO_HOLD);
  assert.ok(opening.calmEnd < opening.firstWhyEnd);
  const words = HERO.lines.flatMap(line => line.split(' ')).length;
  assert.ok(opening.heroExitStart + opening.heroExitDuration + opening.heroExitStagger * (words - 1) <= PROLOGUE_WHY_START);
  const src = source('components/Prologue.jsx');
  assert.match(src, /gsap\.set\(heroWords, \{ yPercent: 0, opacity: 1 \}\)/);
  assert.match(src, /ease: "none" \}, PROLOGUE_HERO_HOLD\)/);
  assert.match(source('design.css'), /height: 920svh/);
  // Convert the initial hold into the actual prologue scroll budget.
  const duration = PROLOGUE_RESOLVE_START + 2.66;
  assert.ok(8.2 * PROLOGUE_HERO_HOLD / duration >= 0.4);
});

test('each WHY has a substantial interval after all text and line motion finish', () => {
  WHY.forEach((why,i) => {
    const words = `${why.text} ${why.em}`.split(' ').length;
    const start = PROLOGUE_WHY_START + i * PROLOGUE_WHY_STEP;
    const ready = Math.max(start + .60 + .045 * (words - 1), i === 0 ? PROLOGUE_OPENING.firstWhyEnd : start + .75);
    const exit = start + PROLOGUE_WHY_EXIT;
    assert.ok(exit - ready >= .6, `WHY ${i}: ${exit-ready}`);
    assert.ok(PROLOGUE_STOPS[i] >= ready && PROLOGUE_STOPS[i] < exit);
  });
});

test('resolve remains readable before line retraction', () => {
  const words = Object.values(WHY_RESOLVE).join(' ').split(' ').length;
  const ready = .1 + .5 + .035 * (words-1);
  assert.ok(PROLOGUE_RESOLVE_RETRACT - ready >= .6);
  assert.ok(PROLOGUE_STOPS[4] > PROLOGUE_RESOLVE_START + ready);
  assert.ok(PROLOGUE_STOPS[4] < PROLOGUE_RESOLVE_START + PROLOGUE_RESOLVE_RETRACT);
});

test('every conversation message has an interval after reveal/list movement completes', () => {
  for (let i=0;i<MESSAGE_STARTS.length;i++) {
    const ready = MESSAGE_STARTS[i] + (i % 2 ? .19 : .14);
    const exit = MESSAGE_STARTS[i+1] ?? CONVERSATION_EXIT;
    assert.ok(exit-ready >= .28, `message ${i} hold ${exit-ready}`);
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
    assert.ok(ends[i]-t >= .6);
    assert.ok(DIFF_STOPS[i] >= t && DIFF_STOPS[i] <= ends[i]);
  });
  // 600% of viewport scroll, not a time-locked transition: the clock gets
  // more than one whole viewport of travel, over 80% more than the old design.
  assert.ok(6*p.orbitDuration/(p.end+.01) > 1.3);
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
    const plan = buildTopicScrollPlan(distance,targets,height);
    near(topicXAtScroll(plan,0),0);
    near(topicXAtScroll(plan,plan.scrollDistance),distance);
    assert.ok(plan.scrollDistance > distance*.9 + 1.5*height);
    let last = 0;
    for (let i=0;i<=500;i++) {
      const x=topicXAtScroll(plan,plan.scrollDistance*i/500);
      assert.ok(x>=last-1e-6);
      last=x;
    }
    for (let i=1;i<plan.segments.length;i++) {
      const a=plan.segments[i-1],b=plan.segments[i];
      near(a.end,b.start); near(a.to,b.from);
      near(topicXAtScroll(plan,b.start),b.from);
      near(topicXAtScroll(plan,b.start-1e-7),topicXAtScroll(plan,b.start+1e-7));
    }
    // Reverse navigation evaluates the same positions, without state or queues.
    const positions=Array.from({length:31},(_,i)=>plan.scrollDistance*i/30);
    const forward=positions.map(y=>topicXAtScroll(plan,y));
    assert.deepEqual([...positions].reverse().map(y=>topicXAtScroll(plan,y)), [...forward].reverse());
  }
});

test('each topic has a complete SVG throughout its reading interval, including rounding', () => {
  for (const [width,height] of [[320,568],[390,844],[700,900],[768,1024],[1440,900],[2560,1440]]) {
    const {distance,targets} = geometry(width);
    const plan=buildTopicScrollPlan(distance,targets,height);
    targets.forEach((target,i)=>{
      const hold=plan.segments.find(s=>Math.abs(s.from-target)<1e-6 && s.from===s.to);
      assert.ok(hold,`missing hold ${width}/${i}`);
      assert.ok(hold.end-hold.start>=height*.30-1e-6);
      for (const frac of [0,.5,1]) {
        const x=topicXAtScroll(plan,hold.start+(hold.end-hold.start)*frac);
        const progress=topicDrawProgress(x-.25,target,width);
        near(progress,1);
        for (const line of ART[TOPICS[i].key].paths) near(topicLineProgress(progress,line.lag),1);
      }
    });
  }
});

test('horizontal plan handles duplicate/clamped/zero-width destinations and resize', () => {
  const plan=buildTopicScrollPlan(200,[0,100,100,300,-40,NaN],800);
  assert.equal(plan.segments.filter(s=>s.from===s.to).length,3);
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
