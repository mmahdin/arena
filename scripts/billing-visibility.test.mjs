import assert from 'node:assert/strict';
import { test } from 'node:test';
import { purchasablePlans, showAllowance, paymentAvailable } from '../src/features/payment/visibility.js';

test('welcome is not an actionable plan, ordinary free and paid plans remain', () => {
  const welcome = { id: 'welcome', welcome: true, priceRial: 0 };
  const free = { id: 'free', welcome: false, priceRial: 0 };
  const paid = { id: 'paid', priceRial: 100 };
  const topup = { id: 'topup', topUp: true, priceRial: 50 };
  assert.deepEqual(purchasablePlans([welcome, free, paid, topup]), [free, paid, topup]);
  assert.deepEqual(purchasablePlans(undefined), []);
});

test('received and exhausted welcome grants remain visible in balance, not catalog', () => {
  for (const remainingMessages of [50, 0]) {
    const data = { plans: [], items: [], remainingMessages, planAccessEnforced: false,
      allowances: { items: [{ source: 'welcome', messageLimit: 50, usedMessages: 50 - remainingMessages }] } };
    assert.equal(showAllowance(data), true);
    assert.equal(paymentAvailable(data), true);
  }
  assert.equal(showAllowance({ remainingMessages: 0 }), false);
  assert.equal(paymentAvailable({ plans: [{ welcome: true }], items: [] }), false);
  assert.equal(paymentAvailable({ planAccessEnforced: true }), true);
});
