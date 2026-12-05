// The catalog is server-owned. A changed revision/checkout version (or price)
// invalidates an earlier selection rather than silently accepting new terms.
export function planSelectionKey(plan) {
  return JSON.stringify(['plan', plan.id, plan.revision, plan.checkoutVersion, plan.payableRial]);
}

export function offerSelectionKey(offer) {
  return JSON.stringify(['offer', offer.version, offer.amountRial]);
}

export function canSelectPlan(plan) {
  return !plan.welcome && (plan.priceRial === 0 ? !plan.claimed : Boolean(plan.checkoutVersion));
}

export function planGroups(plans) {
  return [
    { key: 'standard', plans: plans.filter(plan => !plan.topUp) },
    { key: 'extra', plans: plans.filter(plan => plan.topUp) },
  ].filter(group => group.plans.length).map(group => ({
    ...group,
    commonDuration: group.plans.every(plan => plan.durationDays === group.plans[0].durationDays)
      ? group.plans[0].durationDays : null,
  }));
}

export function selectedPurchase(plans, offer, items, key) {
  const plan = plans.find(plan => canSelectPlan(plan) && planSelectionKey(plan) === key);
  if (plan) {
    const free = plan.priceRial === 0;
    const checkout = free ? null : { planId: plan.id, version: plan.checkoutVersion };
    const pending = checkout && items.find(item => item.status === 'pending'
      && item.planId === plan.id && item.offerVersion === checkout.version);
    return { key, plan, free, checkout, pending, title: plan.title, amountRial: plan.payableRial, sandbox: plan.sandbox };
  }
  if (offer && offerSelectionKey(offer) === key) {
    const latest = items[0];
    const pending = latest?.status === 'pending' && latest.offerVersion === offer.version ? latest : null;
    return { key, free: false, checkout: offer, pending, title: offer.title, amountRial: offer.amountRial, sandbox: offer.sandbox };
  }
  return null;
}
