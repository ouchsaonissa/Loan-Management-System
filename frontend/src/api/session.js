const keys = [
  'accessToken',
  'refreshToken',
  'username',
  'fullName',
  'role',
  'userId',
  'customerId',
];
let epoch = 0;
export const sessionEpoch = () => epoch;
export function saveSession(data) {
  epoch += 1;
  keys.forEach((key) => localStorage.setItem(key, data[key] ?? ''));
  window.dispatchEvent(new Event('auth-changed'));
}
export function clearSession() {
  epoch += 1;
  keys.forEach((key) => localStorage.removeItem(key));
  window.dispatchEvent(new Event('auth-changed'));
}
