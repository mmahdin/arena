import React, { useEffect, useRef, useState } from 'react';
import { BackButton, BottomSheet, PrimaryButton } from '../../components/UI';
import { ChevronLeft } from 'lucide-react';
import { browserAuthContext } from '../../core/api/browserAuthState';
import { isUnauthorized } from '../../core/api/http';
import { paymentApi, zarinPalCheckoutUrl } from './api';
import { purchasablePlans, showAllowance, paymentAvailable } from './visibility';
import { canSelectPlan, offerSelectionKey, planGroups, planSelectionKey, selectedPurchase } from './catalog';
import './payment.css';

const price = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });

const amountLabel = (rial) => `${price.format(rial / 10)} تومان`;
const needsSessionRefresh = (error) => isUnauthorized(error) || error?.code === 'PAYMENT_SESSION_CHANGED';

export function usePaymentAvailability(onUnauthorized) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    paymentApi.list(controller.signal).then((result) => {
      if (!controller.signal.aborted) setAvailable(paymentAvailable(result));
    }).catch((error) => {
      if (!controller.signal.aborted && needsSessionRefresh(error)) void onUnauthorized();
    });
    return () => controller.abort();
  }, [onUnauthorized]);

  return available;
}

const durationLabel = (days) => days === 0 ? 'بدون انقضا' : `اعتبار ${price.format(days)} روزه`;

function PlanOption({ plan, commonDuration, selection, onSelect, busy }) {
  const key = planSelectionKey(plan);
  const free = plan.priceRial === 0;
  const available = canSelectPlan(plan);
  return (
    <label className="payment-plan-option">
      <input type="radio" name="payment-plan" checked={selection === key}
        disabled={Boolean(busy) || !available} onChange={() => onSelect(key)} />
      <span className="payment-plan-info">
        <span className="payment-plan-name"><bdi dir="auto">{plan.title}</bdi><span className="payment-plan-count"> · {price.format(plan.messageLimit)} پیام</span></span>
        {plan.description?.trim() && <span className={`payment-plan-description${available ? ' payment-plan-description--preview' : ''}`} dir="auto">{plan.description}</span>}
        {commonDuration === null && <span className="payment-plan-description">{durationLabel(plan.durationDays)}</span>}
        {plan.discountEndsAt && !free && plan.payableRial < plan.priceRial && <span className="payment-plan-description">تخفیف تا {date.format(new Date(plan.discountEndsAt))}</span>}
        {plan.sandbox && <span className="payment-plan-description">درگاه آزمایشی</span>}
        {!available && <span className="payment-plan-description">{free ? 'قبلاً دریافت شده' : 'خرید فعلاً در دسترس نیست'}</span>}
      </span>
      <span className="payment-plan-price">
        <strong>{free ? 'رایگان' : price.format(plan.payableRial / 10)}</strong>
        {!free && <span className="payment-currency">تومان</span>}
        {!free && plan.payableRial < plan.priceRial && <del>{price.format(plan.priceRial / 10)}</del>}
      </span>
    </label>
  );
}

function DetailLink({ children, onClick }) {
  return <button type="button" className="payment-detail-link" onClick={onClick}>{children}<ChevronLeft size={16} aria-hidden="true" /></button>;
}

export default function Payments({ back, onSessionUnauthorized }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [view, setView] = useState('catalog');
  const [selection, setSelection] = useState(null);
  const [review, setReview] = useState(false);
  const scroll = useRef(null);
  const heading = useRef(null);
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
      setSelection(null);
      setReview(false);
      setReload((value) => value + 1);
    };
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      action.current?.abort();
    };
  }, []);

  const plans = purchasablePlans(data?.plans);
  const offer = data?.offer;
  const latest = data?.items[0];
  const purchase = selectedPurchase(plans, offer, data?.items ?? [], selection);
  const hasChoices = plans.some(canSelectPlan) || Boolean(offer);
  const title = view === 'details' ? 'جزئیات موجودی' : view === 'history' ? 'سوابق پرداخت' : 'طرح‌ها و پرداخت‌ها';

  function navigate(next) {
    setView(next);
    scroll.current?.scrollTo(0, 0);
    heading.current?.focus();
  }

  function confirmPurchase(restart = false) {
    if (!purchase || action.current) return;
    setReview(false);
    if (purchase.free) void runPaymentAction(purchase.plan.id, 'claim', purchase.plan);
    else if (purchase.pending && !restart) void runPaymentAction(purchase.pending.id, 'start', purchase.checkout);
    else startNew(purchase.checkout);
  }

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
        setSelection(null);
        setReview(false);
        setReload((value) => value + 1);
        setFeedback({ text: 'این پرداخت قبلاً تأیید شده است.' });
      } else if (kind === 'claim') {
        await paymentApi.claim(id, selected.revision, controller.signal);
        if (!isCurrent()) return;
        setData(null);
        setSelection(null);
        setReview(false);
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
        setSelection(null);
        setReview(false);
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
  const purchaseBusy = busy?.kind === 'start' || busy?.kind === 'claim';
  const actionLabel = purchase?.free ? 'دریافت طرح رایگان' : purchase?.pending ? 'ادامهٔ پرداخت' : 'ادامه خرید';

  return (
    <section className="app-screen settings-screen payment-screen" aria-labelledby="payment-title">
      <header className="settings-header">
        <BackButton onClick={view === 'catalog' ? back : () => navigate('catalog')} />
        <h1 id="payment-title" ref={heading} tabIndex={-1}>{title}</h1>
      </header>
      <div className="settings-scroll payment-scroll" ref={scroll}>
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
            {view !== 'history' && showAllowance(data) && (
              <section className="payment-balance" aria-labelledby="payment-balance-title">
                <div className="payment-section-heading">
                  <h2 id="payment-balance-title">موجودی پیام‌های تو</h2>
                  {view === 'catalog' && Boolean(data.allowances?.items?.length) && <DetailLink onClick={() => navigate('details')}>جزئیات</DetailLink>}
                </div>
                <p className="payment-balance-value"><strong>{price.format(data.remainingMessages ?? 0)}</strong> پیام باقی‌مانده</p>
                {data.planAccessEnforced && !data.remainingMessages && <p className="payment-status">برای ادامهٔ گفت‌وگو طرح یا پیام اضافه دریافت کن.</p>}
                {!data.planAccessEnforced && <p className="payment-status">فعلاً گفت‌وگو از این سهمیه کم نمی‌کند.</p>}
                {view === 'details' && (
                  <div className="payment-allowance-details">
                    <ul>{(data.allowances?.items ?? []).map(grant => <li key={grant.id}>
                      <div><strong dir="auto">{grant.source === 'manual' ? 'پیام‌های هدیه' : grant.title}</strong><span>{grant.expiresAt ? `تا ${date.format(new Date(grant.expiresAt))}` : 'بدون انقضا'}</span></div>
                      <strong>{price.format(grant.messageLimit - grant.usedMessages)} پیام</strong>
                    </li>)}</ul>
                    {data.allowances?.truncated && <p className="payment-status">حداکثر ۱۰۰ سهمیه نمایش داده می‌شود. موجودی کل کامل است.</p>}
                  </div>
                )}
              </section>
            )}

            {view === 'catalog' && (
              <>
                {planGroups(plans).map(group => (
                  <section key={group.key} aria-labelledby={`payment-${group.key}-title`}>
                    <div className="payment-section-heading">
                      <h2 id={`payment-${group.key}-title`}>{group.key === 'extra' ? 'پیام اضافه' : group.commonDuration === 30 ? 'طرح‌های ماهانه' : 'طرح‌های گفت‌وگو'}</h2>
                      {group.commonDuration !== null && <span>{durationLabel(group.commonDuration)}</span>}
                    </div>
                    <div className="payment-plans" role="group" aria-labelledby={`payment-${group.key}-title`}>
                      {group.plans.map(plan => <PlanOption key={plan.id} {...{ plan, commonDuration: group.commonDuration, selection: purchase?.key, onSelect: setSelection, busy }} />)}
                    </div>
                  </section>
                ))}
                {offer && (
                  <section aria-labelledby="payment-offer-title">
                    <div className="payment-section-heading"><h2 id="payment-offer-title">پرداخت</h2></div>
                    <label className="payment-plan-option">
                      <input type="radio" name="payment-plan" checked={purchase?.key === offerSelectionKey(offer)} disabled={Boolean(busy)} onChange={() => setSelection(offerSelectionKey(offer))} />
                      <span className="payment-plan-info"><bdi className="payment-plan-name" dir="auto">{offer.title}</bdi>{offer.sandbox && <span className="payment-plan-description">درگاه آزمایشی</span>}</span>
                      <span className="payment-plan-price"><strong>{price.format(offer.amountRial / 10)}</strong><span className="payment-currency">تومان</span></span>
                    </label>
                  </section>
                )}
                {!plans.length && !offer && <p className="payment-empty">فعلاً طرحی برای خرید در دسترس نیست.</p>}
                <div className="payment-history-link"><DetailLink onClick={() => navigate('history')}>سوابق پرداخت</DetailLink></div>
              </>
            )}

            {view === 'history' && (
              <section className="settings-section" aria-labelledby="payment-history">
                <h2 id="payment-history" className="sr-only">پرداخت‌های اخیر</h2>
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
            )}
          </>
        )}
      </div>
      {data && !loadError && view === 'catalog' && hasChoices && (
        <footer className="payment-footer">
          <PrimaryButton disabled={!purchase || Boolean(busy)} onClick={() => setReview(true)}>
            {purchaseBusy ? 'در حال انجام…' : !purchase ? 'یک طرح انتخاب کن' : purchase.free ? actionLabel : `${actionLabel} · ${amountLabel(purchase.amountRial)}`}
          </PrimaryButton>
          {purchase && !purchase.free && purchase.plan && <p>پرداخت یک‌باره، بدون تمدید خودکار</p>}
        </footer>
      )}
      {review && purchase && !loadError && view === 'catalog' && (
        <BottomSheet open onClose={() => setReview(false)} title="مرور خرید" className="payment-review">
          <div className="payment-row"><strong dir="auto">{purchase.title}</strong><strong>{purchase.free ? 'رایگان' : amountLabel(purchase.amountRial)}</strong></div>
          {purchase.plan && <>
            <p className="payment-status">{price.format(purchase.plan.messageLimit)} پیام · {durationLabel(purchase.plan.durationDays)}</p>
            {purchase.plan.description?.trim() && <p className="payment-review-description" dir="auto">{purchase.plan.description}</p>}
            {purchase.plan.discountEndsAt && !purchase.free && purchase.plan.payableRial < purchase.plan.priceRial && <p className="payment-status">تخفیف تا {date.format(new Date(purchase.plan.discountEndsAt))}</p>}
          </>}
          {purchase.sandbox && <p className="payment-status">درگاه آزمایشی</p>}
          {purchase.pending && <p className="payment-status">برای این طرح یک پرداخت ناتمام داری.</p>}
          <PrimaryButton disabled={Boolean(busy)} onClick={() => confirmPurchase()}>{purchase.free ? 'دریافت طرح رایگان' : purchase.pending ? 'ادامهٔ پرداخت' : 'تأیید و ورود به درگاه'}</PrimaryButton>
          {purchase.pending && <div className="payment-actions"><button type="button" disabled={Boolean(busy)} onClick={() => confirmPurchase(true)}>شروع پرداخت جدید</button></div>}
        </BottomSheet>
      )}
    </section>
  );
}
