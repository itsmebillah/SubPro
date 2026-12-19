const express = require('express');
const cors = require('cors');
const { PLANS, validateSubscription } = require('./lib/subscription');

const app = express();

// Restrict CORS when CORS_ORIGIN is configured (comma-separated list);
// the prototype default stays open for local development.
const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors(corsOrigins.length ? { origin: corsOrigins } : undefined));
app.use(express.json({ limit: '16kb' }));

app.get('/api/plans', (req, res) => {
  res.json(PLANS);
});

app.post('/api/subscribe', (req, res) => {
  const result = validateSubscription(req.body);
  if (!result.ok) {
    return res.status(400).json({ success: false, errors: result.errors });
  }
  const { plan, email, name } = result.value;
  // Prototype only: nothing is persisted or charged yet. The price always
  // comes from the server-side catalogue, never from the request body.
  return res.status(201).json({
    success: true,
    message: 'Subscription started',
    subscription: { planId: plan.id, planName: plan.name, price: plan.price, email, name },
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found.' });
});

// JSON body errors (malformed JSON, oversized payload) get a JSON reply
// instead of Express's default HTML error page.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, error: 'Request body too large.' });
  }
  if (err instanceof SyntaxError) {
    return res.status(400).json({ success: false, error: 'Malformed JSON body.' });
  }
  return res.status(500).json({ success: false, error: 'Internal server error.' });
});

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`API running on port ${port}`));
}

module.exports = app;
