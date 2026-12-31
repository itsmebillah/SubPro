const express = require('express');
const cors = require('cors');
const app = express();

const pricingPlans = {
    monthly: [
        { id: 'basic', name: 'Basic', price: 9.99 },
        { id: 'pro', name: 'Pro', price: 19.99 },
        { id: 'enterprise', name: 'Enterprise', price: 49.99 }
    ]
};

app.disable('x-powered-by');
app.use(cors());
app.use(express.json());

// Mock API endpoints
app.get('/api/plans', (req, res) => {
    res.json(pricingPlans.monthly);
});

app.post('/api/subscribe', (req, res) => {
    res.json({ success: true, message: 'Subscription started' });
});

// Any other route or method is a JSON 404, not Express's default HTML page,
// so API clients always get a parseable response.
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Error handler: without this, a malformed JSON body falls through to
// Express's default handler, which returns an HTML page containing the full
// stack trace (including server file paths). Return JSON instead and never
// expose internals to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        return res.status(400).json({ error: 'Invalid JSON body' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Request body too large' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
});

// Hosting platforms assign the port through the PORT environment variable;
// fall back to 3000 for local runs. Ignore values that are not a valid port.
function resolvePort(value) {
    const port = Number(value);
    return Number.isInteger(port) && port > 0 && port <= 65535 ? port : 3000;
}

if (require.main === module) {
    const port = resolvePort(process.env.PORT);
    app.listen(port, () => console.log(`API running on port ${port}`));
}

module.exports = app;
module.exports.resolvePort = resolvePort;
