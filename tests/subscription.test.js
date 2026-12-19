'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { PLANS, validateSubscription } = require('../lib/subscription');

test('accepts a valid plan and email, normalizing both', () => {
  const result = validateSubscription({ planId: ' Pro ', email: ' User@Example.COM ', name: ' Masum ' });
  assert.equal(result.ok, true);
  assert.equal(result.value.plan.id, 'pro');
  assert.equal(result.value.plan.price, 19.99);
  assert.equal(result.value.email, 'user@example.com');
  assert.equal(result.value.name, 'Masum');
});

test('ignores a client-sent price; the catalogue price wins', () => {
  const result = validateSubscription({ planId: 'enterprise', email: 'a@example.com', price: 0.01 });
  assert.equal(result.ok, true);
  assert.equal(result.value.plan.price, 49.99);
});

test('rejects a missing or unknown planId', () => {
  assert.match(validateSubscription({ email: 'a@example.com' }).errors.planId, /required/);
  assert.match(
    validateSubscription({ planId: 'gold', email: 'a@example.com' }).errors.planId,
    /Unknown planId/
  );
  assert.equal(validateSubscription({ planId: 42, email: 'a@example.com' }).ok, false);
});

test('rejects missing and malformed emails', () => {
  for (const email of [undefined, '', 'not-an-email', 'a@b', 'a..b@example.com', 'a@example', 42]) {
    const result = validateSubscription({ planId: 'basic', email });
    assert.equal(result.ok, false, `email should be rejected: ${String(email)}`);
    assert.ok(result.errors.email);
  }
});

test('rejects a non-object body', () => {
  for (const body of [undefined, null, 'basic', ['basic'], 42]) {
    assert.equal(validateSubscription(body).ok, false);
  }
});

test('name is optional but validated when present', () => {
  assert.equal(validateSubscription({ planId: 'basic', email: 'a@example.com' }).value.name, '');
  assert.equal(
    validateSubscription({ planId: 'basic', email: 'a@example.com', name: '   ' }).ok,
    false
  );
  assert.equal(
    validateSubscription({ planId: 'basic', email: 'a@example.com', name: 'x'.repeat(101) }).ok,
    false
  );
});

test('every catalogue plan is subscribable', () => {
  for (const plan of PLANS) {
    assert.equal(validateSubscription({ planId: plan.id, email: 'a@example.com' }).ok, true);
  }
});
