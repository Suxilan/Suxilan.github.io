let sessionToken = '';

export const bootstrap = async () => {
  const response = await fetch('/api/bootstrap');
  if (!response.ok) throw new Error('Studio API is unavailable.');
  const data = (await response.json()) as { token: string; astroPort: number };
  sessionToken = data.token;
  return data;
};

export const api = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const headers = new Headers(init.headers);
  headers.set('x-studio-token', sessionToken);
  if (init.body && !(init.body instanceof FormData))
    headers.set('content-type', 'application/json');
  const response = await fetch(path, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
  return data;
};

export const jsonRequest = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
