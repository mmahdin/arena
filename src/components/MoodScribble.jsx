import React, { useLayoutEffect, useMemo, useRef } from 'react';

const STAR_OPACITY = 0.88;

function cubicLine(start, segments) {
  return (progress) => {
    const position = progress * segments.length;
    const index = Math.min(Math.floor(position), segments.length - 1);
    const fraction = position - index;
    const remaining = 1 - fraction;
    const from = index === 0 ? start : segments[index - 1][2];
    const [control1, control2, to] = segments[index];
    return from.map((value, axis) =>
      remaining ** 3 * value
      + 3 * remaining ** 2 * fraction * control1[axis]
      + 3 * remaining * fraction ** 2 * control2[axis]
      + fraction ** 3 * to[axis]);
  };
}

const STROKE_STYLES = [
  {
    // Broad outer loops wrap around a tightly crossed center.
    pointAt: cubicLine([258, 81], [
      [[247, 89], [241, 97], [232, 100]],
      [[254, 94], [286, 104], [290, 128]],
      [[295, 154], [233, 178], [170, 167]],
      [[119, 158], [96, 123], [131, 98]],
      [[166, 73], [237, 94], [254, 137]],
      [[270, 178], [208, 209], [159, 193]],
      [[116, 179], [131, 130], [171, 124]],
      [[209, 116], [240, 151], [219, 180]],
      [[201, 206], [147, 196], [142, 165]],
      [[136, 139], [177, 132], [189, 151]],
      [[198, 169], [161, 183], [161, 162]],
      [[162, 140], [207, 121], [244, 135]],
      [[291, 153], [302, 199], [261, 208]],
      [[212, 219], [103, 189], [65, 156]],
      [[29, 125], [52, 79], [122, 70]],
      [[181, 62], [268, 96], [275, 143]],
      [[285, 204], [127, 229], [77, 197]],
      [[40, 174], [101, 122], [144, 130]],
      [[184, 137], [167, 181], [134, 197]],
      [[101, 213], [108, 237], [157, 241]],
      [[199, 244], [261, 236], [283, 212]],
      [[264, 208], [235, 211], [218, 214]],
    ]),
    speed: 940, paceVariation: 0.14, irregularity: 2.4, pressureCycles: 7,
  },
  {
    // The overlaps spread out into wider, lower loops.
    pointAt: cubicLine([64, 139], [
      [[88, 112], [150, 94], [198, 111]],
      [[244, 126], [257, 165], [225, 194]],
      [[195, 220], [130, 224], [103, 192]],
      [[80, 165], [111, 125], [152, 126]],
      [[191, 126], [217, 153], [197, 179]],
      [[177, 205], [138, 195], [137, 165]],
      [[135, 137], [198, 132], [239, 154]],
      [[278, 175], [268, 211], [225, 218]],
      [[184, 225], [135, 205], [134, 181]],
      [[133, 157], [183, 142], [225, 155]],
      [[247, 162], [264, 173], [280, 173]],
    ]),
    speed: 610, paceVariation: 0.12, irregularity: 1.4, pressureCycles: 5,
  },
  {
    // A broad turn and a smaller loop with room between them.
    pointAt: cubicLine([70, 181], [
      [[91, 201], [131, 218], [175, 194]],
      [[208, 176], [230, 117], [202, 103]],
      [[170, 87], [124, 112], [122, 148]],
      [[121, 174], [158, 187], [184, 173]],
      [[207, 160], [193, 142], [175, 149]],
      [[153, 158], [170, 183], [204, 184]],
      [[242, 185], [265, 160], [279, 127]],
    ]),
    speed: 415, paceVariation: 0.10, irregularity: 0.8, pressureCycles: 3,
  },
  {
    // A wide, smooth sweep with just one remaining crossing.
    pointAt: cubicLine([76, 153], [
      [[95, 183], [120, 206], [156, 207]],
      [[199, 209], [232, 179], [220, 145]],
      [[210, 118], [167, 119], [153, 145]],
      [[140, 171], [173, 191], [215, 174]],
      [[244, 162], [259, 130], [274, 116]],
    ]),
    speed: 325, paceVariation: 0.08, irregularity: 0.35, pressureCycles: 2,
  },
  {
    // One broad, open sweep under the star.
    pointAt: cubicLine([108, 123], [
      [[79, 147], [89, 202], [131, 216]],
      [[173, 231], [217, 201], [212, 151]],
      [[210, 122], [230, 103], [254, 94]],
    ]),
    speed: 255, paceVariation: 0.07, irregularity: 0, pressureCycles: 1.5,
  },
];

function sampleStroke(level) {
  const { pointAt, speed, paceVariation, irregularity, pressureCycles } = STROKE_STYLES[level];
  const sampleCount = 430;
  const centerline = Array.from({ length: sampleCount + 1 }, (_, index) => {
    const progress = index / sampleCount;
    const phase = progress * pressureCycles * 2 * Math.PI;
    const [x, y] = pointAt(progress);
    const driftX = Math.sin(phase * 2.7 + 0.28) + 0.32 * Math.sin(phase * 4.3);
    const driftY = Math.cos(phase * 2.1 + 0.6) + 0.28 * Math.sin(phase * 4.9);
    return [x + irregularity * driftX, y + irregularity * driftY];
  });

  let time = 0;
  const samples = centerline.map(([x, y], index) => {
    const [previousX, previousY] = centerline[Math.max(0, index - 1)];
    const [nextX, nextY] = centerline[Math.min(index + 1, sampleCount)];
    const incomingX = x - previousX;
    const incomingY = y - previousY;
    const outgoingX = nextX - x;
    const outgoingY = nextY - y;
    const bend = Math.atan2(Math.abs(incomingX * outgoingY - incomingY * outgoingX), incomingX * outgoingX + incomingY * outgoingY);
    const progress = index / sampleCount;
    const phase = progress * pressureCycles * 2 * Math.PI;

    // Keep a steady drawing pace between turns, with slower pen contact and lift.
    const rhythm = 0.7 * Math.sin(progress * 7 * Math.PI + 0.9) + 0.3 * Math.sin(phase * 1.27);
    const endPace = 0.46 + 0.54 * Math.min(1, progress * 14, (1 - progress) * 14);
    const penSpeed = speed * (1 + paceVariation * rhythm) * endPace;
    const segmentLength = Math.hypot(incomingX, incomingY);
    const turnSlowdown = 1 + Math.min(1.4, 13 * bend / Math.max(1, segmentLength));
    time += 1000 * segmentLength * turnSlowdown / penSpeed;

    const taper = Math.min(1, 0.33 + progress * 36, 0.18 + (1 - progress) * 36);
    const halfWidth = (1.35 + 0.20 * Math.sin(phase * 1.13 + 0.19) + 0.13 * Math.cos(phase * 0.73)) * taper;
    const tangentX = nextX - previousX;
    const tangentY = nextY - previousY;
    const tangentLength = Math.hypot(tangentX, tangentY);
    const offsetX = -halfWidth * tangentY / tangentLength;
    const offsetY = halfWidth * tangentX / tangentLength;
    return { time, halfWidth, left: [x + offsetX, y + offsetY], right: [x - offsetX, y - offsetY] };
  });
  return { samples, duration: time };
}

const coordinate = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`;

function inkOutline(samples, index, fraction = 0) {
  const visible = samples.slice(0, index + 1);
  const tip = samples[index];
  let tipRadius = tip.halfWidth;
  if (fraction > 0) {
    const next = samples[index + 1];
    const interpolate = (value, target) => value + fraction * (target - value);
    tipRadius = interpolate(tip.halfWidth, next.halfWidth);
    visible.push({
      left: tip.left.map((value, axis) => interpolate(value, next.left[axis])),
      right: tip.right.map((value, axis) => interpolate(value, next.right[axis])),
    });
  }

  const left = visible.map((sample) => coordinate(sample.left));
  const right = visible.reverse().map((sample) => coordinate(sample.right));
  const startRadius = samples[0].halfWidth.toFixed(2);
  const endRadius = tipRadius.toFixed(2);
  return `M${left.join('L')}A${endRadius},${endRadius} 0 0 0 ${right.join('L')}A${startRadius},${startRadius} 0 0 0 ${left[0]}Z`;
}

export default function MoodScribble({ level }) {
  const stroke = useRef(null);
  const star = useRef(null);
  const { samples, duration } = useMemo(() => sampleStroke(level), [level]);
  const completeOutline = useMemo(() => inkOutline(samples, samples.length - 1), [samples]);

  useLayoutEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const ink = stroke.current;
    const accent = star.current;
    const finish = () => {
      ink.setAttribute('d', completeOutline);
      accent?.style.removeProperty('opacity');
    };
    if (preference?.matches) {
      finish();
      return;
    }

    ink.setAttribute('d', '');
    if (accent) accent.style.opacity = '0';
    let startedAt;
    let index = 0;
    let frame = window.requestAnimationFrame(draw);

    function draw(now) {
      startedAt ??= now;
      const elapsed = now - startedAt;
      if (elapsed >= duration) {
        finish();
        return;
      }

      while (samples[index + 1].time < elapsed) index++;
      const time = samples[index].time;
      const fraction = (elapsed - time) / (samples[index + 1].time - time);
      ink.setAttribute('d', inkOutline(samples, index, fraction));
      if (accent && elapsed >= duration - 180) {
        accent.style.opacity = String(STAR_OPACITY * (elapsed - duration + 180) / 180);
      }
      frame = window.requestAnimationFrame(draw);
    }

    const onPreferenceChange = (event) => {
      if (!event.matches) return;
      window.cancelAnimationFrame(frame);
      finish();
    };
    preference?.addEventListener?.('change', onPreferenceChange);
    return () => {
      window.cancelAnimationFrame(frame);
      preference?.removeEventListener?.('change', onPreferenceChange);
    };
  }, [completeOutline, duration, samples]);

  return (
    <svg className="mood-scribble" viewBox="0 0 340 300" aria-hidden="true" focusable="false">
      <path ref={stroke} d={completeOutline} fill="currentColor" />
      {level === 4 && (
        <path
          ref={star}
          d="M170 137L172.6 144.8L180.4 147.4L172.6 150L170 157.8L167.4 150L159.6 147.4L167.4 144.8L170 137Z"
          fill="currentColor"
          opacity={STAR_OPACITY}
        />
      )}
    </svg>
  );
}
