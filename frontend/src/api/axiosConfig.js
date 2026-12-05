import axios from 'axios';
import { clearSession, saveSession, sessionEpoch } from './session.js';
const baseURL = import.meta.env?.VITE_API_BASE_URL || '/api';
const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});
const authClient = axios.create({ baseURL, timeout: 15000 });
let refreshPromise;
const isAuth = (url) => /^\/?auth\//.test(url || '');
apiClient.interceptors.request.use((config) => {
  if (!isAuth(config.url)) {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || !original || isAuth(original.url))
      throw error;
    if (original._retry) {
      clearSession();
      throw error;
    }
    original._retry = true;
    const token = localStorage.getItem('refreshToken');
    if (!token) {
      clearSession();
      throw error;
    }
    // A request sent with the previous token may finish after a refresh has completed.
    const currentAccessToken = localStorage.getItem('accessToken');
    if (
      currentAccessToken &&
      original.headers.Authorization !== 'Bearer ' + currentAccessToken
    ) {
      original.headers.Authorization = 'Bearer ' + currentAccessToken;
      return apiClient(original);
    }
    if (!refreshPromise) {
      const before = sessionEpoch();
      refreshPromise = authClient
        .post('/auth/refresh', { refreshToken: token })
        .then(({ data }) => {
          if (
            before !== sessionEpoch() ||
            localStorage.getItem('refreshToken') !== token
          )
            throw new Error('Session changed');
          saveSession(data);
          return data.accessToken;
        })
        .catch((refreshError) => {
          if (
            before === sessionEpoch() &&
            localStorage.getItem('refreshToken') === token
          )
            clearSession();
          throw refreshError;
        })
        .finally(() => {
          refreshPromise = undefined;
        });
    }
    const newToken = await refreshPromise;
    original.headers.Authorization = 'Bearer ' + newToken;
    return apiClient(original);
  },
);
export async function logoutSession() {
  const refreshToken = localStorage.getItem('refreshToken');
  clearSession();
  if (refreshToken) await authClient.post('/auth/logout', { refreshToken });
}
export default apiClient;
export function getApiErrorMessage(
  error,
  fallback = 'Request failed. Please try again.',
) {
  const data = error.response?.data;
  if (typeof data === 'string') return data;
  if (data?.errors)
    return Object.entries(data.errors)
      .map(([field, message]) => field + ': ' + message)
      .join(', ');
  if (data?.message) return data.message;
  if (error.code === 'ECONNABORTED')
    return 'The request timed out. Please try again.';
  if (error.message === 'Network Error')
    return 'Cannot reach the server. Please try again.';
  return fallback;
}
