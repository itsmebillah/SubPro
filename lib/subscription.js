'use strict';

// Server-side plan catalogue. Prices live here, never in the request body:
// a client sending its own price must not change what it is charged.
const PLANS = [
  { id: 'basic', name: 'Basic', price: 9.99 },
  { id: 'pro', name: 'Pro', price: 19.99 },
  { id: 'enterprise', name: 'Enterprise', price: 49.99 },
];

const EMAIL_PATTERN =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;

function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  return email.length <= 254 && !email.includes('..') && EMAIL_PATTERN.test(email)
    ? email
    : '';
}

/**
 * Validate a POST /api/subscribe body.
 *
 * Returns { ok: true, value: { plan, email, name } } where plan is the
 * server-side catalogue entry, or { ok: false, errors } with one message
 * per invalid field. Unknown fields (including any client-sent price) are
 * ignored rather than trusted.
 */
function validateSubscription(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: { body: 'A JSON object body is required.' } };
  }

  const errors = {};

  const planId = typeof body.planId === 'string' ? body.planId.trim().toLowerCase() : '';
  const plan = PLANS.find((candidate) => candidate.id === planId);
  if (!planId) {
    errors.planId = 'planId is required.';
  } else if (!plan) {
    errors.planId = `Unknown planId. Valid plans: ${PLANS.map((p) => p.id).join(', ')}.`;
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    errors.email = 'A valid email address is required.';
  }

  let name = '';
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 100) {
      errors.name = 'name must be a string of 1 to 100 characters when provided.';
    } else {
      name = body.name.trim();
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, value: { plan, email, name } };
}

module.exports = { PLANS, normalizeEmail, validateSubscription };
