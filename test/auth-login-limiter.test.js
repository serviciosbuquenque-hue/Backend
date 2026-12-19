const test = require('node:test');
const assert = require('node:assert/strict');
const { createAuthLoginLimiter } = require('../auth-login-limiter');

function invokeMiddleware(middleware, ip) {
  let nextCalled = false;
  const response = {
    headers: {},
    statusCode: 200,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  middleware({ ip }, response, () => { nextCalled = true; });
  return { response, nextCalled };
}

test('login limiter blocks after the failure threshold and isolates client IPs', () => {
  const limiter = createAuthLoginLimiter({ maxFailures: 2, windowMs: 60000, nowFn: () => 1000 });
  const client = { ip: '192.0.2.10' };

  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal(invokeMiddleware(limiter.middleware, client.ip).nextCalled, true);
    limiter.recordFailure(client);
  }

  const blocked = invokeMiddleware(limiter.middleware, client.ip);
  assert.equal(blocked.nextCalled, false);
  assert.equal(blocked.response.statusCode, 429);
  assert.equal(blocked.response.headers['Retry-After'], '60');
  assert.equal(invokeMiddleware(limiter.middleware, '192.0.2.11').nextCalled, true);
});

test('login limiter expires failures and resets after successful authentication', () => {
  let now = 1000;
  const limiter = createAuthLoginLimiter({ maxFailures: 1, windowMs: 10000, nowFn: () => now });
  const client = { ip: '192.0.2.20' };

  limiter.recordFailure(client);
  assert.equal(invokeMiddleware(limiter.middleware, client.ip).response.statusCode, 429);
  limiter.reset(client);
  assert.equal(invokeMiddleware(limiter.middleware, client.ip).nextCalled, true);

  limiter.recordFailure(client);
  now += 10000;
  assert.equal(invokeMiddleware(limiter.middleware, client.ip).nextCalled, true);
});
