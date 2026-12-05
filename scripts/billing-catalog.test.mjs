import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canSelectPlan, offerSelectionKey, planGroups, planSelectionKey, selectedPurchase } from '../src/features/payment/catalog.js';

const standard = { id: 'std', title: 'Standard', revision: 'r1', durationDays: 30, messageLimit: 100, priceRial: 2000, payableRial: 1000, checkoutVersion: 'v1' };
const extra = { ...standard, id: 'extra', topUp: true, durationDays: 0, checkoutVersion: 'v2' };

test('group plans without assuming every plan is monthly or lifetime', () => {
  assert.deepEqual(planGroups([standard, extra]).map(g => [g.key, g.commonDuration]), [['standard', 30], ['extra', 0]]);
  assert.equal(planGroups([standard, { ...standard, durationDays: 60 }])[0].commonDuration, null);
  assert.deepEqual(planGroups([]), []);
});
test('only actionable plans can be selected; welcome remains automatic', () => {
  assert.equal(canSelectPlan(standard), true);
  assert.equal(canSelectPlan({ ...standard, checkoutVersion: undefined }), false);
  assert.equal(canSelectPlan({ ...standard, priceRial: 0, claimed: false }), true);
  assert.equal(canSelectPlan({ ...standard, priceRial: 0, claimed: true }), false);
  assert.equal(canSelectPlan({ ...standard, priceRial: 0, welcome: true }), false);
});
test('selection invalidates if plan price, revision or checkout version changes', () => {
  const key = planSelectionKey(standard);
  assert.equal(selectedPurchase([standard], null, [], key).amountRial, 1000);
  for (const change of [{ revision: 'r2' }, { checkoutVersion: 'v2' }, { payableRial: 1500 }, { checkoutVersion: null }]) {
    assert.equal(selectedPurchase([{ ...standard, ...change }], null, [], key), null);
  }
  assert.equal(selectedPurchase([standard], null, [], null), null);
});
test('resume only a pending checkout for the selected plan and version', () => {
  const pending = { id: 'p1', status: 'pending', planId: standard.id, offerVersion: 'v1' };
  assert.equal(selectedPurchase([standard, extra], null, [pending], planSelectionKey(standard)).pending, pending);
  assert.equal(selectedPurchase([standard, extra], null, [pending], planSelectionKey(extra)).pending, undefined);
  assert.equal(selectedPurchase([standard], null, [{ ...pending, offerVersion: 'old' }], planSelectionKey(standard)).pending, undefined);
});
test('ordinary free plans keep their revision and legacy offers keep resume behavior', () => {
  const free = { ...standard, priceRial: 0, payableRial: 0, checkoutVersion: undefined };
  assert.equal(selectedPurchase([free], null, [], planSelectionKey(free)).plan.revision, 'r1');
  const offer = { version: 'legacy', amountRial: 500, title: 'Payment' };
  const pending = { id: 'legacy-id', status: 'pending', offerVersion: 'legacy' };
  const selected = selectedPurchase([], offer, [pending], offerSelectionKey(offer));
  assert.equal(selected.pending, pending);
  assert.equal(selected.checkout, offer);
});
