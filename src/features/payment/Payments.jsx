import React, { useEffect, useRef, useState } from 'react';
import { BackButton, PrimaryButton } from '../../components/UI';
import { browserAuthContext } from '../../core/api/browserAuthState';
import { isUnauthorized } from '../../core/api/http';
import { paymentApi, zarinPalCheckoutUrl } from './api';
import './payment.css';

const price = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });

const amountLabel = (rial) => `${price.format(rial / 10)} تومان`;
const needsSessionRefresh = (error) => isUnauthorized(error) || error?.code === 'PAYMENT_SESSION_CHANGED';

export function usePaymentAvailability(onUnauthorized) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    paymentApi.list(controller.signal).then(({ offer, items, plans, planAccessEnforced }) => {
      if (!controller.signal.aborted) setAvailable(Boolean(offer || items.length || plans?.length || planAccessEnforced));
    }).catch((error) => {
      if (!controller.signal.aborted && needsSessionRefresh(error)) void onUnauthorized();
    });
    return () => controller.abort();
  }, [onUnauthorized]);

  return available;
}

/** Quiet, labelled fact used for a plan's duration and message allowance. */
function PlanStat({ label, value }) {
  return (
    <div className="payment-stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function Payments({ back, onSessionUnauthorized }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const action = useRef(null);
  const lastCheckout = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    paymentApi.list(controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (needsSessionRefresh(error)) void onSessionUnauthorized();
      setLoadError(true);
    });
    return () => controller.abort();
  }, [reload, onSessionUnauthorized]);

  useEffect(() => {
    const restore = (event) => {
      if (!event.persisted) return;
      action.current?.abort();
      action.current = null;
      lastCheckout.current = null;
      setBusy(null);
      setData(null);
      setFeedback(null);
      setReload((value) => value + 1);
    };
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      action.current?.abort();
    };
  }, []);

  const offer = data?.offer;
  const latest = data?.items[0];
  const canResumeLatest = latest?.status === 'pending' && latest.offerVersion === offer?.version;

  async function runPaymentAction(id, kind, selected = offer, previousId = latest?.id ?? null) {
    if (action.current) return;
    const owner = browserAuthContext().principalId;
    const controller = new AbortController();
    const isCurrent = () => !controller.signal.aborted && browserAuthContext().principalId === owner;
    action.current = controller;
    setBusy({ id, kind });
    setFeedback(null);
    let leaving = false;
    try {
      if (kind === 'start') {
        const { payment, payUrl } = await paymentApi.start(id, selected.version, previousId, selected.planId, controller.signal);
        if (!isCurrent()) return;
        if (payUrl) {
          window.location.assign(zarinPalCheckoutUrl(payUrl, payment.sandbox));
          leaving = true;
          return;
        }
        if (payment.status !== 'paid') throw new Error('Missing payment URL');
        lastCheckout.current = null;
        setData(null);
        setReload((value) => value + 1);
        setFeedback({ text: 'این پرداخت قبلاً تأیید شده است.' });
      } else if (kind === 'claim') {
        await paymentApi.claim(id, selected.revision, controller.signal);
        if (!isCurrent()) return;
        setData(null);
        setReload((value) => value + 1);
        setFeedback({ text: 'سهمیهٔ رایگان فعال شد.' });
      } else {
        const payment = await paymentApi.check(id, controller.signal);
        if (!isCurrent()) return;
        setData((current) => ({ ...current, items: current.items.map((row) => row.id === id ? payment : row) }));
        let text = 'این پرداخت هنوز تأیید نشده است.';
        if (payment.status === 'paid') text = payment.referenceId ? 'پرداخت تأیید شد.' : 'پرداخت تأیید شده است. کد پیگیری هنوز در دسترس نیست.';
        setFeedback({ id, text });
        if (payment.planId && payment.status === 'paid') setReload((value) => value + 1);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      if (isUnauthorized(error) && browserAuthContext().principalId === null) void onSessionUnauthorized();
      if (!isCurrent()) return;
      const offerChanged = ['CHECKOUT_OFFER_CHANGED', 'BILLING_PLAN_CONFLICT'].includes(error?.code);
      if (offerChanged || error?.code === 'CHECKOUT_HISTORY_CHANGED') {
        lastCheckout.current = null;
        setData(null);
        setReload((value) => value + 1);
        setFeedback({ error: true, text: offerChanged ? 'مبلغ یا شرایط پرداخت تغییر کرده است. دوباره بررسی کن.'
          : 'تاریخچهٔ پرداخت تغییر کرده است. وضعیت آخرین پرداخت را بررسی کن.' });
      } else {
        const text = { start: 'ورود به درگاه انجام نشد. دوباره تلاش کن.', claim: 'فعال‌سازی طرح کامل نشد. دوباره تلاش کن.', check: 'وضعیت پرداخت مشخص نشد. دوباره بررسی کن.' };
        setFeedback({ id: kind === 'check' ? id : null, error: true, text: text[kind] });
      }
    } finally {
      if (!leaving && action.current === controller) {
        action.current = null;
        if (!controller.signal.aborted) setBusy(null);
      }
    }
  }

  function startNew(selected = offer) {
    if (!selected || action.current) return;
    if (lastCheckout.current?.version !== selected.version) {
      lastCheckout.current = { id: crypto.randomUUID(), version: selected.version, previousId: latest?.id ?? null };
    }
    void runPaymentAction(lastCheckout.current.id, 'start', selected, lastCheckout.current.previousId);
  }

  const startingId = busy?.kind === 'start' ? busy.id : null;
  // One `lastCheckout` is shared by every card on screen, so a new checkout only
  // belongs to the card whose offer version it was created for.
  const startingNew = (selected) => startingId !== null && startingId === lastCheckout.current?.id
    && lastCheckout.current?.version === selected.version;

  return (
    <section className="app-screen settings-screen payment-screen" aria-labelledby="payment-title">
      <header className="settings-header">
        <BackButton onClick={back} />
        <h1 id="payment-title">طرح‌ها و پرداخت‌ها</h1>
      </header>
      <div className="settings-scroll">
        {feedback && !feedback.id && (
          <p className={`payment-note ${feedback.error ? 'payment-note--error' : ''}`} role={feedback.error ? 'alert' : 'status'}>
            {feedback.text}
          </p>
        )}
        {loadError ? (
          <div className="payment-notice" role="alert">
            <p>اطلاعات پرداخت در دسترس نیست.</p>
            <button type="button" onClick={() => setReload((value) => value + 1)}>تلاش دوباره</button>
          </div>
        ) : !data ? (
          <>
            <p className="sr-only" role="status">در حال دریافت پرداخت‌ها…</p>
            <div className="payment-skeleton" aria-hidden="true">
              <span className="payment-skeleton-line payment-skeleton-line--title" />
              <div className="payment-skeleton-card" />
              <div className="payment-skeleton-card" />
            </div>
          </>
        ) : (
          <>
            {data.planAccessEnforced && (
              <section className="payment-balance" aria-labelledby="payment-balance-title">
                <h2 id="payment-balance-title">سهمیهٔ گفت‌وگو</h2>
                {data.remainingMessages > 0 ? (
                  <>
                    <p className="payment-balance-value">
                      <strong>{price.format(data.remainingMessages)}</strong> پیام
                    </p>
                    <p className="payment-status">در طرح‌های فعال تو باقی مانده است.</p>
                  </>
                ) : (
                  <>
                    <p className="payment-balance-value payment-balance-value--empty">سهمیهٔ فعالی نداری</p>
                    <p className="payment-status">برای ادامهٔ گفت‌وگو با تیا یکی از طرح‌ها را انتخاب کن.</p>
                  </>
                )}
              </section>
            )}

            {Boolean(data.plans?.length) && (
              <section className="settings-section" aria-labelledby="payment-plans-title">
                <h2 id="payment-plans-title">طرح‌ها</h2>
                <div className="payment-plans">
                  {data.plans.map((plan) => {
                    const selected = { planId: plan.id, version: plan.checkoutVersion };
                    const pending = plan.checkoutVersion && data.items.find((item) => item.status === 'pending'
                      && item.planId === plan.id && item.offerVersion === plan.checkoutVersion);
                    const isFree = plan.priceRial === 0;
                    const discounted = plan.payableRial !== plan.priceRial;
                    return (
                      <article key={plan.id} className="payment-plan" aria-labelledby={`plan-${plan.id}`}>
                        <div className="payment-plan-head">
                          <h3 id={`plan-${plan.id}`} dir="auto">{plan.title}</h3>
                          {isFree && <span className="payment-badge payment-badge--free">رایگان</span>}
                          {plan.sandbox && <span className="payment-badge">درگاه آزمایشی</span>}
                        </div>
                        {plan.description && <p className="payment-plan-text" dir="auto">{plan.description}</p>}
                        <dl className="payment-stats">
                          <PlanStat label="مدت" value={`${price.format(plan.durationDays)} روز`} />
                          <PlanStat label="پیام" value={price.format(plan.messageLimit)} />
                        </dl>
                        <p className="payment-price">
                          <span className="payment-amount">{isFree ? 'رایگان' : amountLabel(plan.payableRial)}</span>
                          {discounted && !isFree && <del className="payment-amount">{amountLabel(plan.priceRial)}</del>}
                        </p>
                        {plan.discountEndsAt && (
                          <p className="payment-status">تخفیف تا {date.format(new Date(plan.discountEndsAt))}</p>
                        )}
                        {isFree ? (
                          <PrimaryButton disabled={Boolean(busy) || plan.claimed} onClick={() => void runPaymentAction(plan.id, 'claim', plan)}>
                            {plan.claimed ? 'قبلاً دریافت شده' : busy?.kind === 'claim' && busy.id === plan.id ? 'در حال فعال‌سازی…' : 'دریافت طرح رایگان'}
                          </PrimaryButton>
                        ) : plan.checkoutVersion ? (
                          <>
                            <PrimaryButton disabled={Boolean(busy)} onClick={() => (pending
                              ? void runPaymentAction(pending.id, 'start', selected) : startNew(selected))}>
                              {(pending ? startingId === pending.id : startingNew(selected))
                                ? 'در حال اتصال…' : pending ? 'ادامهٔ پرداخت' : 'خرید طرح'}
                            </PrimaryButton>
                            {pending && (
                              <div className="payment-actions">
                                <button type="button" disabled={Boolean(busy)} onClick={() => startNew(selected)}>شروع پرداخت جدید</button>
                              </div>
                            )}
                          </>
                        ) : <p className="payment-status">خرید این طرح فعلاً در دسترس نیست.</p>}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {offer && (
              <section className="settings-section" aria-labelledby="payment-offer-title">
                <h2 id="payment-offer-title">پرداخت</h2>
                <article className="payment-plan" aria-labelledby="payment-offer">
                  <div className="payment-plan-head">
                    <h3 id="payment-offer" dir="auto">{offer.title}</h3>
                    {offer.sandbox && <span className="payment-badge">درگاه آزمایشی</span>}
                  </div>
                  <p className="payment-price"><span className="payment-amount">{amountLabel(offer.amountRial)}</span></p>
                  <PrimaryButton disabled={Boolean(busy)} onClick={canResumeLatest
                    ? () => void runPaymentAction(latest.id, 'start') : () => startNew()}>
                    {(canResumeLatest ? startingId === latest.id : startingNew(offer))
                      ? 'در حال اتصال…' : canResumeLatest ? 'ادامهٔ پرداخت' : 'پرداخت با زرین‌پال'}
                  </PrimaryButton>
                  {canResumeLatest && (
                    <div className="payment-actions">
                      <button type="button" disabled={Boolean(busy)} onClick={() => startNew()}>
                        {startingNew(offer) ? 'در حال اتصال…' : 'شروع پرداخت جدید'}
                      </button>
                    </div>
                  )}
                </article>
              </section>
            )}

            <section className="settings-section" aria-labelledby="payment-history">
              <h2 id="payment-history">پرداخت‌های اخیر</h2>
              {!data.items.length ? (
                <p className="payment-empty">هنوز پرداختی ثبت نشده است.</p>
              ) : (
                <ul className="payment-history">
                  {data.items.map((payment) => {
                    const paid = payment.status === 'paid';
                    return (
                      <li key={payment.id}>
                        <div className="payment-row">
                          <strong dir="auto">{payment.title}</strong>
                          <span className="payment-amount">{amountLabel(payment.amountRial)}</span>
                        </div>
                        <div className="payment-row payment-status">
                          <span className={`payment-state ${paid ? 'payment-state--paid' : ''}`}>
                            <i aria-hidden="true" />
                            {paid ? 'پرداخت موفق' : 'تأیید نشده'}
                            {payment.sandbox && ' · آزمایشی'}
                          </span>
                          <time dateTime={payment.paidAt || payment.createdAt}>
                            {date.format(new Date(payment.paidAt || payment.createdAt))}
                          </time>
                        </div>
                        {payment.referenceId && (
                          <p className="payment-status payment-reference">
                            کد پیگیری <bdi dir="ltr">{payment.referenceId}</bdi>
                          </p>
                        )}
                        {(payment.status === 'pending' || !payment.referenceId) && (
                          <div className="payment-actions">
                            <button type="button" disabled={Boolean(busy)} onClick={() => void runPaymentAction(payment.id, 'check')}>
                              {busy?.kind === 'check' && busy.id === payment.id ? 'در حال بررسی…' : 'بررسی وضعیت'}
                            </button>
                            {payment.status === 'pending' && offer?.version === payment.offerVersion && payment.id !== latest?.id && (
                              <button type="button" disabled={Boolean(busy)} onClick={() => void runPaymentAction(payment.id, 'start')}>
                                {startingId === payment.id ? 'در حال اتصال…' : 'بازگشت به درگاه'}
                              </button>
                            )}
                          </div>
                        )}
                        {feedback?.id === payment.id && (
                          <p className={`payment-note ${feedback.error ? 'payment-note--error' : ''}`} role={feedback.error ? 'alert' : 'status'}>
                            {feedback.text}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
