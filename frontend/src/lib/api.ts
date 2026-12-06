const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const TOKEN_KEY = 'terpbites.token';

export class ApiError extends Error {
 constructor(public status: number, message: string) { super(message); }
}

export const tokenStore = {
 get: () => localStorage.getItem(TOKEN_KEY),
 set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
 clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Called when the API rejects our token (expired, password changed, logged out elsewhere).
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

/** Fetch JSON from the API. Sends the signed-in user's token automatically. */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
 const headers = new Headers(options.headers);
 const token = tokenStore.get();
 if (token && !headers.has('Authorization')) headers.set('Authorization', 'Bearer ' + token);
 if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
 const response = await fetch(API_URL + path, { ...options, headers });
 if (!response.ok) {
  if (response.status === 401 && token) onUnauthorized();
  throw new ApiError(response.status, await errorMessage(response));
 }
 if (response.status === 204) return undefined as T;
 return response.json() as Promise<T>;
}

async function errorMessage(response: Response): Promise<string> {
 try {
  const body = await response.json();
  if (typeof body.detail === 'string') return body.detail;
  // FastAPI validation errors: [{loc, msg}, ...]
  if (Array.isArray(body.detail)) return body.detail.map((d: { loc?: unknown[]; msg: string }) => `${d.loc?.at(-1) ?? 'field'}: ${d.msg}`).join('; ');
 } catch { /* not JSON */ }
 return 'Request failed (' + response.status + ')';
}

export const json = (body: unknown) => JSON.stringify(body);
