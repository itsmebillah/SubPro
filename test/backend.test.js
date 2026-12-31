const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

const app = require('../backend');

let server;
let baseUrl;

before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('GET /api/plans still returns the monthly plans as JSON', async () => {
    const res = await fetch(`${baseUrl}/api/plans`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/json/);
    const plans = await res.json();
    assert.deepEqual(plans.map((p) => p.id), ['basic', 'pro', 'enterprise']);
});

test('unknown route returns a JSON 404, not an HTML page', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.match(res.headers.get('content-type'), /application\/json/);
    assert.deepEqual(await res.json(), { error: 'Not found' });
});

test('wrong method on a known route returns a JSON 404', async () => {
    const res = await fetch(`${baseUrl}/api/plans`, { method: 'DELETE' });
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Not found' });
});

test('malformed JSON returns a JSON 400 without leaking a stack trace', async () => {
    const res = await fetch(`${baseUrl}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{bad json',
    });
    assert.equal(res.status, 400);
    assert.match(res.headers.get('content-type'), /application\/json/);
    const text = await res.text();
    assert.deepEqual(JSON.parse(text), { error: 'Invalid JSON body' });
    assert.doesNotMatch(text, /SyntaxError|at JSON\.parse|node_modules|<html/i);
});

test('responses do not advertise Express via X-Powered-By', async () => {
    const res = await fetch(`${baseUrl}/api/plans`);
    assert.equal(res.headers.get('x-powered-by'), null);
});

test('resolvePort honours a valid PORT and falls back otherwise', () => {
    assert.equal(app.resolvePort('4567'), 4567);
    assert.equal(app.resolvePort(undefined), 3000);
    assert.equal(app.resolvePort(''), 3000);
    assert.equal(app.resolvePort('not-a-port'), 3000);
    assert.equal(app.resolvePort('0'), 3000);
    assert.equal(app.resolvePort('70000'), 3000);
    assert.equal(app.resolvePort('3000.5'), 3000);
});

test('server started directly listens on the PORT environment variable', async () => {
    const port = 4567;
    const child = spawn(process.execPath, [path.join(__dirname, '..', 'backend.js')], {
        env: { ...process.env, PORT: String(port) },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('server did not start in time')), 5000);
            child.stdout.on('data', (chunk) => {
                if (String(chunk).includes(`port ${port}`)) {
                    clearTimeout(timer);
                    resolve();
                }
            });
            child.on('exit', (code) => {
                clearTimeout(timer);
                reject(new Error(`server exited early with code ${code}`));
            });
        });
        const res = await fetch(`http://127.0.0.1:${port}/api/plans`);
        assert.equal(res.status, 200);
    } finally {
        child.kill();
    }
});
