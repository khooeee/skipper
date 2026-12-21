import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test, { type TestContext } from 'node:test';
import { checkModel } from './runner/checkModel.ts';

const request = { agent: 'terminus-2', model: 'openai/qwen', apiKey: 'secret' };

async function serve(t: TestContext, status: number, ids: string[] = []) {
  const seen: { url?: string; key?: string }[] = [];
  const server = createServer((incoming, outgoing) => {
    seen.push({ url: incoming.url, key: incoming.headers.authorization });
    outgoing.writeHead(status, { 'content-type': 'application/json' });
    outgoing.end(JSON.stringify({ data: ids.map((id) => ({ id })) }));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return { apiBase: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`, seen };
}

test('passes when the server lists the model', async (t) => {
  const { apiBase, seen } = await serve(t, 200, ['other', 'qwen']);
  assert.equal(await checkModel({ ...request, apiBase: `${apiBase}/` }), null);
  assert.deepEqual(seen, [{ url: '/v1/models', key: 'Bearer secret' }]);
});

test('matches names with slashes and Ollama tags', async (t) => {
  const { apiBase } = await serve(t, 200, ['mlx-community/Qwen', 'llama:latest']);
  assert.equal(await checkModel({ ...request, model: 'openai/mlx-community/Qwen', apiBase }), null);
  assert.equal(await checkModel({ ...request, model: 'openai/llama', apiBase }), null);
});

test('names the models a server has when ours is missing', async (t) => {
  const { apiBase } = await serve(t, 200, ['a', 'b']);
  assert.match(await checkModel({ ...request, apiBase }) ?? '', /does not list openai\/qwen\. It has a, b\.$/);
});

test('reports a refused key and a server error', async (t) => {
  const refused = await serve(t, 401);
  assert.match(await checkModel({ ...request, apiBase: refused.apiBase }) ?? '', /refused the API key/);
  const broken = await serve(t, 502);
  assert.match(await checkModel({ ...request, apiBase: broken.apiBase }) ?? '', /returned HTTP 502/);
});

test('accepts servers that do not list models', async (t) => {
  assert.equal(await checkModel({ ...request, apiBase: (await serve(t, 404)).apiBase }), null);
  assert.equal(await checkModel({ ...request, apiBase: (await serve(t, 200)).apiBase }), null);
});

test('reports a server that is not there', async () => {
  assert.match(await checkModel({ ...request, apiBase: 'http://127.0.0.1:1/v1' }) ?? '', /No model server answered/);
});

test('skips agents and models with nothing to check', async () => {
  assert.equal(await checkModel({ ...request, agent: 'oracle', apiBase: 'http://127.0.0.1:1/v1' }), null);
  assert.equal(await checkModel({ ...request, apiBase: '' }), null);
  assert.equal(await checkModel({ ...request, model: '', apiBase: '' }), 'terminus-2 needs a model.');
});
