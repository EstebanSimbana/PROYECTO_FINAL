const publishedOrigin = document.querySelector('meta[name="violetta-api"]')?.content;
const separateLocal = location.port === '5500' && ['127.0.0.1', 'localhost'].includes(location.hostname);
const base = location.hostname.endsWith('.github.io')
  ? publishedOrigin + '/api/v1'
  : separateLocal ? location.protocol + '//' + location.hostname + ':5050/api/v1' : '/api/v1';
let token;

export function acceptToken(value) {
  token = value;
}

export class RequestError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const sessionExpired = new EventTarget();

export async function request(path, options = {}) {
  const { method = 'GET', body, key, auth = true } = options;
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-Violetta-Request'] = '1';
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (key) headers['Idempotency-Key'] = key;

  let response;
  try {
    response = await fetch(base + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin', signal: AbortSignal.timeout(65000)
    });
  } catch {
    throw new RequestError('La API no respondió. Comprueba tu conexión y vuelve a intentar.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && auth) sessionExpired.dispatchEvent(new Event('expired'));
    throw new RequestError(data.error?.message ?? 'La API está temporalmente indisponible.', response.status, data.error?.details);
  }
  return data;
}

export const get = path => request(path);
export const send = (path, method, body, key) => request(path, { method, body, key });

export async function allPages(path) {
  const data = [];
  const separator = path.includes('?') ? '&' : '?';
  let page = 1;
  let end;
  do {
    const result = await get(path + separator + 'limit=100&page=' + page);
    data.push(...result.data);
    end = result.totalPages;
    page += 1;
  } while (page <= end);
  return data;
}
