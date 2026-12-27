import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import test from 'node:test';
import { createComposer } from '../server/compose.mjs';

const origin = 'https://example.test';
const plan = {
  mode: 'create', name: 'Focus timer', parts: ['TimeDial', 'TimerControls'],
  links: [], reply: 'Press Start.', changes: [{ field: 'minutes', value: '5' }],
};
const identify = () => ({ origin, ip: '192.0.2.1' });

async function call(handler, {
  method = 'POST', headers = {}, body = { prompt: 'Set a five minute timer' }, stream = false,
} = {}) {
  const req = Object.assign(Readable.from(stream ? [JSON.stringify(body)] : []), {
    method, headers: { origin, 'content-type': 'application/json', ...headers },
    ...(stream ? {} : { body }),
  });
  const res = new EventEmitter();
  let result;
  res.writeHead = (status, headers) => { result = { status, headers }; };
  res.end = (json) => { result.body = JSON.parse(json); };
  await handler(req, res);
  return result;
}

test('availability and rejection paths do not contact OpenAI', async () => {
  const fetchProvider = () => assert.fail('provider should not be called');
  const local = createComposer({ identify, fetchProvider });
  assert.deepEqual((await call(local, { method: 'GET' })).body, { available: false });
  assert.equal((await call(local)).status, 503);
  const live = createComposer({ apiKey: 'fixture-key', identify, fetchProvider });
  assert.deepEqual((await call(live, { method: 'GET' })).body, { available: true });
  assert.equal((await call(live, { headers: { origin: 'https://other.test' } })).status, 403);
  assert.equal((await call(live, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await call(live, { body: { prompt: 'X'.repeat(6000) } })).status, 413);
  assert.equal((await call(live, { body: { prompt: '' } })).status, 400);
});

test('uses the server key for both body formats and limits requests per client', async () => {
  let upstreamCalls = 0;
  const handler = createComposer({
    apiKey: 'fixture-key', identify,
    async fetchProvider(url, options) {
      upstreamCalls++;
      assert.equal(url, 'https://api.openai.com/v1/responses');
      assert.equal(options.headers.Authorization, 'Bearer fixture-key');
      assert.equal(JSON.parse(options.body).store, false);
      return Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(plan) }] }],
      });
    },
  });
  for (let i = 0; i < 6; i++) {
    const result = await call(handler, { stream: i % 2 === 0 });
    assert.equal(result.status, 200);
    assert.equal(result.headers['Cache-Control'], 'no-store');
    assert.deepEqual(result.body, plan);
  }
  assert.equal((await call(handler)).status, 429);
  assert.equal(upstreamCalls, 6);
});
