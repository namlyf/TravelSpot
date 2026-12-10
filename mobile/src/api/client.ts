import { API_URL } from '../config';

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

// Error thrown for every failed call. Mirrors the web's api() error: status, code, fields, message
export class ApiError extends Error {
  status: number;
  code?: string;
  fields?: Record<string, string>;
  constructor(message: string, status: number, code?: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// One function for every API call. Success -> returns `data`. Failure -> throws ApiError.
export async function api<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let res: Response;
  try {
    res = await fetch(API_URL + url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Không kết nối được máy chủ', 0);
  }

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const e = json?.error;
    // 401 while we hold a token = token expired/invalid -> log out.
    // (Wrong password at login has no token yet, so it does not trigger this.)
    if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
    throw new ApiError(e?.message ?? 'Có lỗi xảy ra', res.status, e?.code, e?.fields);
  }
  return json.data as T;
}
