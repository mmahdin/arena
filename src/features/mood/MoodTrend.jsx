import React, { useMemo } from 'react';
import { BackButton } from '../../components/UI';
import { localDateKey } from './model';
import { TREND_DAYS, buildTrendDays, formatTrendDate, moodTitle, recordedDayCount } from './trend';
import './mood-trend.css';

const LEVELS = 5;
const AXIS = [
  { level: 4, label: 'خوب' },
  { level: 2, label: 'میانه' },
  { level: 0, label: 'سخت' },
];

/** Position along the plot as a 0..1 fraction, oldest day first. */
const posX = (index, count) => (count > 1 ? index / (count - 1) : 0);
const posY = (level) => 1 - level / (LEVELS - 1);

/**
 * The recorded days as dots, joined only where two recorded days sit next to each
 * other on the calendar. A day without a check-in is left empty rather than drawn
 * at zero or interpolated across: it is a missing self-report, not a low mood.
 *
 * The grid and the connecting lines are one SVG stretched to the plot box; the dots
 * are separate round elements, so no width can squash them into ellipses. The dots
 * are decorative here — every value is listed in full below the chart.
 */
function TrendPlot({ series }) {
  const points = series
    .map((day, index) => ({ ...day, index }))
    .filter((day) => day.level !== null);
  const segments = points.filter((point, at) => at > 0 && points[at - 1].index === point.index - 1);
  const count = series.length;
  const oldest = series[0];
  const newest = series[count - 1];

  return (
    <div className="mt-plot">
      <div className="mt-axis" aria-hidden="true">
        {AXIS.map(({ level, label }) => (
          <span key={level} style={{ '--mt-pos-y': posY(level) }}>{label}</span>
        ))}
      </div>
      {/* Time runs with the page: oldest day at the start (right) edge, today at
          the end (left). The fixed direction keeps the SVG and the dots aligned. */}
      <div
        className="mt-plot-area"
        dir="rtl"
        role="img"
        aria-label={`نمودار حال ثبت‌شده در ${TREND_DAYS.toLocaleString('fa-IR')} روز گذشته. هر روز به‌صورت فهرست، پایین همین صفحه هست.`}
      >
        <svg className="mt-chart" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {AXIS.map(({ level }) => (
            <line key={level} className="mt-grid" x1="0" x2="100" y1={posY(level) * 100} y2={posY(level) * 100} />
          ))}
          {segments.map((point) => {
            const previous = series[point.index - 1];
            return (
              <line
                key={`${previous.date}-${point.date}`}
                className="mt-line"
                x1={100 - posX(point.index - 1, count) * 100}
                y1={posY(previous.level) * 100}
                x2={100 - posX(point.index, count) * 100}
                y2={posY(point.level) * 100}
              />
            );
          })}
        </svg>
        {points.map((point) => (
          <span
            key={point.date}
            className={`mt-dot${point.isToday ? ' is-today' : ''}`}
            style={{ '--mt-pos-x': posX(point.index, count), '--mt-pos-y': posY(point.level) }}
            aria-hidden="true"
          />
        ))}
      </div>
      <p className="mt-range" aria-hidden="true">
        <span>{formatTrendDate(oldest.date)}</span>
        <span>{newest.level === null ? formatTrendDate(newest.date) : 'امروز'}</span>
      </p>
    </div>
  );
}

/** Every recorded value, reachable without touching the chart. */
function TrendList({ series }) {
  const rows = series.filter((day) => day.level !== null).reverse();
  return (
    <ol className="mt-list">
      {rows.map((day) => (
        <li key={day.date}>
          <span className="mt-list-day">{day.isToday ? 'امروز' : formatTrendDate(day.date)}</span>
          <span className="mt-list-mood">
            <i aria-hidden="true" data-mood={day.level} />
            {moodTitle(day.level)}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function MoodTrend({ back, mood, onReloadMood }) {
  const today = localDateKey();
  const series = useMemo(() => buildTrendDays(mood?.entries ?? [], { today }), [mood?.entries, today]);
  const recordedDays = recordedDayCount(series);
  const phase = mood?.userId ? mood.phase : 'loading';

  let body;
  if (phase === 'loading' || phase === 'idle') {
    body = <p className="connected-status" role="status">در حال بارگذاری…</p>;
  } else if (phase === 'error' && recordedDays === 0) {
    body = (
      <div className="connected-notice" role="alert">
        <p>روند حالت بارگذاری نشد.</p>
        <button type="button" onClick={onReloadMood}>تلاش دوباره</button>
      </div>
    );
  } else if (recordedDays === 0) {
    body = (
      <p className="mt-empty">
        هنوز حالی ثبت نکردی. هر وقت خواستی از جوانهٔ صفحهٔ اصلی حالت رو ثبت کن تا روندش این‌جا بمونه.
      </p>
    );
  } else {
    body = (
      <>
        <p className="mt-lead">
          {`در ${TREND_DAYS.toLocaleString('fa-IR')} روز گذشته ${recordedDays.toLocaleString('fa-IR')} روز حالت رو ثبت کردی. روزهای بدون ثبت خالی مونده.`}
        </p>
        <TrendPlot series={series} />
        <h2 className="mt-list-title">روزهای ثبت‌شده</h2>
        <TrendList series={series} />
        {phase === 'error' && (
          <div className="connected-notice" role="alert">
            <p>ممکنه تازه‌ترین ثبت‌هات این‌جا نباشه.</p>
            <button type="button" onClick={onReloadMood}>تلاش دوباره</button>
          </div>
        )}
      </>
    );
  }

  return (
    <section className="app-screen mood-trend-screen" aria-labelledby="mood-trend-title">
      <header className="mt-header">
        <BackButton onClick={back} />
        <h1 id="mood-trend-title">روند حالِ من</h1>
      </header>
      <div className="mt-scroll">{body}</div>
    </section>
  );
}
