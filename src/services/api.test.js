import test from 'node:test';
import assert from 'node:assert/strict';

const jsonHeaders = {
  'Content-Type': 'application/json'
};

function createJsonResponse(body, options = {}) {
  return new Response(JSON.stringify(body), {
    status: options.status || 200,
    headers: jsonHeaders
  });
}

async function withMockedFetch(mockFetch, callback) {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;

  try {
    return await callback();
  } finally {
    globalThis.fetch = previousFetch;
  }
}

test('fetchCurrentSession retries transient GET network failures before returning data', async () => {
  const calls = [];
  const { fetchCurrentSession } = await import('./api.js');

  const result = await withMockedFetch(
    async (url, options) => {
      calls.push({ url, options });

      if (calls.length === 1) {
        throw new TypeError('Failed to fetch');
      }

      return createJsonResponse({
        success: true,
        data: {
          userId: 1,
          username: 'admin'
        }
      });
    },
    () => fetchCurrentSession()
  );

  assert.deepEqual(result, {
    success: true,
    data: {
      userId: 1,
      username: 'admin'
    }
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, '/api/staff/session');
  assert.equal(calls[1].url, '/api/staff/session');
});

test('fetchCurrentSession throws the final GET network failure after retries are exhausted', async () => {
  const calls = [];
  const { fetchCurrentSession } = await import('./api.js');

  await assert.rejects(
    () =>
      withMockedFetch(
        async () => {
          calls.push('fetch');
          throw new TypeError(`Failed to fetch ${calls.length}`);
        },
        () => fetchCurrentSession()
      ),
    /Failed to fetch 3/
  );

  assert.equal(calls.length, 3);
});

test('fetchCurrentSession does not retry real HTTP errors', async () => {
  const calls = [];
  const { fetchCurrentSession } = await import('./api.js');

  await assert.rejects(
    () =>
      withMockedFetch(
        async () => {
          calls.push('fetch');
          return createJsonResponse(
            {
              success: false,
              message: 'Authentication is required.'
            },
            {
              status: 401
            }
          );
        },
        () => fetchCurrentSession()
      ),
    /Authentication is required/
  );

  assert.equal(calls.length, 1);
});

test('loginAccount does not retry POST network failures', async () => {
  const calls = [];
  const { loginAccount } = await import('./api.js');

  await assert.rejects(
    () =>
      withMockedFetch(
        async () => {
          calls.push('fetch');
          throw new TypeError('Failed to fetch');
        },
        () => loginAccount({ username: 'admin', password: 'admin123' })
      ),
    /Failed to fetch/
  );

  assert.equal(calls.length, 1);
});
