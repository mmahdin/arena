import { useRef } from "react";
import Split from "./Split";
import { storyTimeToScroll, PROLOGUE_WHY_START, PROLOGUE_WHY_STEP, PROLOGUE_STOPS, PROLOGUE_OPENING, PROLOGUE_WHY_EXIT, PROLOGUE_RESOLVE_START, PROLOGUE_RESOLVE_RETRACT } from "../lib/story-stops.js";
import Arrow from "./Arrow";
import { DownloadIcon } from "./Icons";
import { HERO, WHY, WHY_RESOLVE, LINKS } from "../content/site";
import {
  gsap,
  ScrollTrigger,
  registerGsap,
  useIsoLayoutEffect,
  prefersReducedMotion,
  scrollToTarget,
  EASE
} from "../lib/motion";
import {
  makeStates,
  anchorOf,
  computeFrame
} from "../lib/thread";
export default function Prologue() {
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const heroInnerRef = useRef(null);
  const svgRef = useRef(null);
  const blurRef = useRef(null);
  const mainRef = useRef(null);
  const echoRefs = useRef([]);
  const groupRef = useRef(null);
  const bloomRef = useRef(null);
  const cueAt = useRef(null);
  useIsoLayoutEffect(() => {
    registerGsap();
    const wrap = wrapRef.current;
    const stage = stageRef.current;
    const build = () => {
      const reduced = prefersReducedMotion();
      const svg = svgRef.current;
      const heroInner = heroInnerRef.current;
      const mobileLayout = window.matchMedia("(max-width: 759px), (orientation: portrait) and (max-width: 1099px)");
      const view = { pos: 0, drawA: 0, drawB: 1, retract: 0, bloom: 0, time: 0, fitToHero: 1 };
      const pointer = { x: 0, y: 0 };
      const target = { x: 0, y: 0 };
      let layout;
      let states;
      let anchor;
      let maxR;
      let heroArt;
      let filterOn = false;
      const render = () => {
        const f = computeFrame({
          states,
          pos: view.pos,
          stagger: view.pos < 2 ? PROLOGUE_OPENING.pointStagger : 0.85,
          time: view.time,
          pointer,
          layout,
          verticalFit: heroArt && view.fitToHero > 0 ? { ...heroArt, amount: view.fitToHero } : null,
          drawA: 0.5 * view.retract,
          drawB: Math.min(view.drawB, 1 - 0.5 * view.retract)
        });
        const main = mainRef.current;
        main.setAttribute("d", f.main);
        main.style.strokeDasharray = f.dashArray;
        main.style.strokeDashoffset = f.dashOffset;
        echoRefs.current.forEach((p, i) => {
          if (!p) return;
          p.setAttribute("d", f.echoes[i] || "M0 0");
          p.style.opacity = String(f.echoOpacity * Math.min(1, view.drawB * 1.4));
        });
        const group = groupRef.current;
        if (f.transform) group.setAttribute("transform", f.transform);
        else group.removeAttribute("transform");
        const blurring = f.blur > 0.05;
        if (blurring !== filterOn) {
          filterOn = blurring;
          if (blurring) group.setAttribute("filter", "url(#thread-blur)");
          else group.removeAttribute("filter");
        }
        if (blurring) blurRef.current?.setAttribute("stdDeviation", f.blur.toFixed(2));
        group.style.opacity = String(1 - Math.min(1, view.bloom * 6));
        bloomRef.current.style.clipPath = `circle(${(view.bloom * maxR).toFixed(1)}px at ${anchor.x.toFixed(1)}px ${anchor.y.toFixed(1)}px)`;
      };
      const measure = () => {
        const W = svg.clientWidth;
        const H = svg.clientHeight;
        const mobile = mobileLayout.matches;
        const artGap = 16;
        const bottom = Math.max(0, H - artGap);
        const top = Math.min(bottom, heroInner.offsetTop + heroInner.offsetHeight + artGap);
        heroArt = mobile ? { top, bottom } : null;
        layout = { W, H, mobile };
        states = makeStates(layout, heroArt);
        anchor = anchorOf(layout);
        maxR = Math.hypot(W, H) * 1.05;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        render();
      };
      measure();
      const resize = new ResizeObserver(measure);
      resize.observe(svg);
      resize.observe(heroInner);
      if (reduced) return () => resize.disconnect();
      // The initial reading interval is a finished hero, even when the visitor scrolls
      // immediately or returns to the top. Do not let a time-based entrance
      // tween compete with the scrubbed exit for the same text transforms.
      const heroWords = stage.querySelectorAll(".hero .w");
      const heroRest = stage.querySelectorAll(".hero-rest, .cue");
      const items = gsap.utils.toArray(stage.querySelectorAll(".why-item"));
      gsap.set(heroWords, { yPercent: 0, opacity: 1 });
      gsap.set(heroRest, { autoAlpha: 1, y: 0 });
      gsap.set(items, { autoAlpha: 0 });
      gsap.set(stage.querySelectorAll(".why-item .w"), { yPercent: 112 });
      const opening = PROLOGUE_OPENING;
      const tl = gsap.timeline({
        defaults: { ease: EASE.move },
        scrollTrigger: {
          id: "story-prologue",
          trigger: wrap,
          start: "top top",
          end: "bottom bottom",
          scrub: true
        }
      });
      // Lenis already eases the scroll and computeFrame smooths each point.
      // Linear timeline progress avoids compressing the morph into a burst.
      tl.to(view, { pos: 1, duration: opening.calmEnd, ease: "none" }, 0)
        .to(view, { pos: 2, duration: opening.firstWhyEnd - opening.calmEnd, ease: "none" }, opening.calmEnd)
        .to(heroWords, {
          yPercent: -140, duration: opening.heroExitDuration,
          ease: "power1.inOut", stagger: opening.heroExitStagger
        }, opening.heroExitStart)
        .to(heroRest, {
          autoAlpha: 0, y: -16, duration: opening.heroExitDuration, ease: "power1.inOut"
        }, opening.heroExitStart)
        .to(view, { fitToHero: 0, duration: 0.3 }, opening.heroExitStart + opening.heroExitDuration);
      // The hero and each readable statement travel gently upwards with the
      // gesture, instead of freezing while the visitor scrolls.
      tl.fromTo(heroInner, { y: 0 }, {
        y: -32, duration: opening.heroExitStart + opening.heroExitDuration,
        ease: "none"
      }, 0);
      const S0 = PROLOGUE_WHY_START;
      const STEP = PROLOGUE_WHY_STEP;
      items.slice(0, 4).forEach((item, k) => {
        const s = S0 + k * STEP;
        const words = item.querySelectorAll(".w");
        tl.addLabel(`story:${k}`, PROLOGUE_STOPS[k]);
        tl.fromTo(item, { y: 12 }, { y: -22, duration: STEP - 0.02, ease: "none" }, s);
        tl.set(item, { autoAlpha: 1 }, s - 0.01).fromTo(
          words,
          { yPercent: 112 },
          { yPercent: 0, duration: 0.6, ease: EASE.soft, stagger: 0.045 },
          s
        );
        // The first WHY uses the dedicated, non-overlapping opening morph.
        if (k > 0) tl.to(view, { pos: k + 2, duration: 1 }, s - 0.25);
        tl.to(words, { yPercent: -140, duration: 0.38, ease: EASE.leave, stagger: 0.022 }, s + PROLOGUE_WHY_EXIT).set(item, { autoAlpha: 0 }, s + STEP - 0.02);
      });
      cueAt.current = () => storyTimeToScroll(tl.scrollTrigger, tl.labels["story:0"]);
      const r0 = PROLOGUE_RESOLVE_START;
      const resolve = items[4];
      tl.fromTo(resolve, { y: 12 }, { y: -22, duration: PROLOGUE_RESOLVE_RETRACT + 0.45, ease: "none" }, r0);
      tl.to(view, { pos: 6, duration: 0.5 }, r0).set(resolve, { autoAlpha: 1 }, r0 + 0.1).fromTo(
        resolve.querySelectorAll(".w"),
        { yPercent: 112 },
        { yPercent: 0, duration: 0.5, ease: EASE.soft, stagger: 0.035 },
        r0 + 0.1
      ).addLabel("story:4", PROLOGUE_STOPS[4]).to(view, { retract: 1, duration: 0.45 }, r0 + PROLOGUE_RESOLVE_RETRACT).to(view, { bloom: 1, duration: 0.6, ease: "power2.inOut" }, r0 + 1.90);

      let active = true;
      const st = ScrollTrigger.create({
        trigger: wrap,
        start: "top bottom",
        end: "bottom top",
        onToggle: (s) => active = s.isActive
      });
      const tick = (_t, dt) => {
        if (!active) return;
        view.time += dt / 1e3;
        pointer.x += (target.x - pointer.x) * 0.05;
        pointer.y += (target.y - pointer.y) * 0.05;
        render();
      };
      render();
      gsap.ticker.add(tick);
      const onMove = (e) => {
        if (e.pointerType === "touch") return;
        target.x = e.clientX / window.innerWidth * 2 - 1;
        target.y = e.clientY / window.innerHeight * 2 - 1;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => {
        resize.disconnect();
        gsap.ticker.remove(tick);
        window.removeEventListener("pointermove", onMove);
        tl.scrollTrigger?.kill();
        tl.kill();
        st.kill();
      };
    };
    return build();
  }, []);
  return <section id="top" ref={wrapRef} className="pin-wrap prologue" aria-label="آغاز">
      <div ref={stageRef} className="pin-stage prologue-stage">
        <div ref={bloomRef} className="bloom" aria-hidden="true" />

        <svg ref={svgRef} className="thread-svg" aria-hidden="true" focusable="false">
          <defs>
            <filter id="thread-blur" x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur ref={blurRef} stdDeviation="0" />
            </filter>
          </defs>
          <g ref={groupRef}>
            {[0, 1, 2, 3].map((i) => <path
    key={i}
    ref={(el) => {
      echoRefs.current[i] = el;
    }}
    className="thread-echo"
    d="M0 0"
  />)}
            <path ref={mainRef} className="thread-main" pathLength={1} d="M0 0" />
          </g>
        </svg>

        {
    /* Chapter 1 */
  }
        <div className="hero">
          <div ref={heroInnerRef} className="hero-inner">
            <h1 className="hero-h1">
              {HERO.lines.map((line, i) => <span key={i} className={`hero-line hero-line-${i}`}>
                  <Split text={line} />
                </span>)}
            </h1>
            <div className="hero-rest">
              <p className="hero-sub">{HERO.sub}</p>
              <div className="hero-actions">
                <a className="cta hero-cta" href={LINKS.app}>
                  <span>{HERO.cta}</span>
                  <Arrow className="cta-arrow" />
                </a>
                <a className="hero-download" href={LINKS.androidDownload} download>
                  <DownloadIcon />
                  <span>دانلود برای اندروید</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <button
    type="button"
    className="cue"
    onClick={() => {
      if (cueAt.current) scrollToTarget(cueAt.current());
    }}
    aria-label="ادامه با اسکرول"
  >
          <span>{HERO.cue}</span>
          <i aria-hidden="true" />
        </button>

        {
    /* Chapter 2 */
  }
        <div className="why">
          {WHY.map((w, i) => <p key={i} className="why-item">
              <span className="why-plain">
                <Split text={w.text} />
              </span>
              <span className="why-em">
                <Split text={w.em} wordClass="em-w" />
              </span>
            </p>)}
          <p className="why-item why-resolve">
            <span className="why-plain">
              <Split text={WHY_RESOLVE.lead} /> <Split text={WHY_RESOLVE.em} wordClass="em-w" />
            </span>
            <span className="why-em">
              <Split text={WHY_RESOLVE.tail} wordClass="em-w" />
            </span>
          </p>
        </div>
      </div>
    </section>;
}
