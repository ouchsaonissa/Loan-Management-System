import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = new EventTarget();
const { saveSession } = await import('../src/api/session.js');
let count = 0;
async function client(adapter) {
  storage.clear();
  saveSession({
    accessToken: 'old-access',
    refreshToken: 'old-refresh',
    role: 'CUSTOMER',
    username: 'test',
  });
  axios.defaults.adapter = adapter;
  return import('../src/api/axiosConfig.js?test=' + count++);
}
const response = (config, data) => ({
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
  data,
});
const denied = (config, status = 401) =>
  Promise.reject(
    new axios.AxiosError(
      'Denied',
      'ERR_BAD_REQUEST',
      config,
      {},
      { status, config, data: {} },
    ),
  );

test('concurrent 401 responses share one refresh and retry both requests', async () => {
  let refreshes = 0;
  const { default: api } = await client(async (config) => {
    if (config.url === '/auth/refresh') {
      refreshes++;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return response(config, {
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        role: 'CUSTOMER',
      });
    }
    if (config.headers.Authorization === 'Bearer old-access')
      return denied(config);
    assert.equal(config.headers.Authorization, 'Bearer new-access');
    return response(config, ['own-loan']);
  });
  const results = await Promise.all([
    api.get('/loans/me'),
    api.get('/loans/me'),
  ]);
  assert.equal(refreshes, 1);
  assert.deepEqual(
    results.map((result) => result.data),
    [['own-loan'], ['own-loan']],
  );
  assert.equal(localStorage.getItem('refreshToken'), 'new-refresh');
});

test('failed refresh clears authentication and preserves unrelated local storage', async () => {
  const { default: api } = await client((config) => denied(config));
  localStorage.setItem('theme', 'dark');
  await assert.rejects(api.get('/loans/me'));
  assert.equal(localStorage.getItem('accessToken'), null);
  assert.equal(localStorage.getItem('refreshToken'), null);
  assert.equal(localStorage.getItem('theme'), 'dark');
});

test('forbidden requests never attempt a refresh', async () => {
  let requests = 0;
  const { default: api } = await client((config) => {
    requests++;
    return denied(config, 403);
  });
  await assert.rejects(api.get('/customers'));
  assert.equal(requests, 1);
  assert.equal(localStorage.getItem('accessToken'), 'old-access');
});

test('retried requests stop after one refresh', async () => {
  let refreshes = 0;
  const { default: api } = await client((config) => {
    if (config.url === '/auth/refresh') {
      refreshes++;
      return Promise.resolve(
        response(config, {
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
        }),
      );
    }
    return denied(config);
  });
  await assert.rejects(api.get('/loans/me'));
  assert.equal(refreshes, 1);
  assert.equal(localStorage.getItem('accessToken'), null);
});

test('logout revokes the refresh token and clears the local session', async () => {
  let revoked;
  const { logoutSession } = await client((config) => {
    revoked = JSON.parse(config.data).refreshToken;
    return Promise.resolve(response(config, null));
  });
  await logoutSession();
  assert.equal(revoked, 'old-refresh');
  assert.equal(localStorage.getItem('accessToken'), null);
});

test('refresh completing after logout cannot restore the session', async () => {
  let finishRefresh;
  let started;
  const refreshing = new Promise((resolve) => {
    started = resolve;
  });
  const { default: api, logoutSession } = await client((config) => {
    if (config.url === '/auth/refresh') {
      started();
      return new Promise((resolve) => {
        finishRefresh = () =>
          resolve(
            response(config, {
              accessToken: 'new-access',
              refreshToken: 'new-refresh',
            }),
          );
      });
    }
    if (config.url === '/auth/logout')
      return Promise.resolve(response(config, null));
    return denied(config);
  });
  const pending = api.get('/loans/me');
  const rejected = assert.rejects(pending);
  await refreshing;
  await logoutSession();
  finishRefresh();
  await rejected;
  assert.equal(localStorage.getItem('accessToken'), null);
});

test('a failed old refresh cannot clear a newly signed-in session', async () => {
  let rejectRefresh;
  let started;
  const refreshing = new Promise((resolve) => {
    started = resolve;
  });
  const { default: api } = await client((config) => {
    if (config.url === '/auth/refresh') {
      started();
      return new Promise((resolve, reject) => {
        rejectRefresh = reject;
      });
    }
    return denied(config);
  });
  const pending = api.get('/loans/me');
  const rejected = assert.rejects(pending);
  await refreshing;
  saveSession({
    accessToken: 'different-account',
    refreshToken: 'different-refresh',
  });
  rejectRefresh(new Error('Old refresh failed'));
  await rejected;
  assert.equal(localStorage.getItem('accessToken'), 'different-account');
});
