import 'server-only';

export const DEFAULT_WP_API_BASE = 'https://kalasmruti.com/wp-json';
export const DEFAULT_WP_ORIGIN = 'https://kalasmruti.com';

export function getWpApiBase(): string {
  return (process.env.WP_API_BASE_URL ?? DEFAULT_WP_API_BASE).replace(/\/+$/, '');
}

export function getWpOrigin(): string {
  const apiBase = getWpApiBase();
  return apiBase.replace(/\/wp-json$/, '') || DEFAULT_WP_ORIGIN;
}

export interface WpFetchOptions {
  timeoutMs?: number;
  retries?: number;
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  { timeoutMs = 4500, retries = 1 }: WpFetchOptions = {},
): Promise<Response | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (response.ok) return response;
      if (response.status < 500 && response.status !== 429) return null;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

export async function wpFetchJson<T>(path: string, options?: WpFetchOptions): Promise<T | null> {
  const base = getWpApiBase();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const response = await fetchWithRetry(
    `${base}${normalized}`,
    {
      headers: { Accept: 'application/json' },
    },
    options,
  );
  if (!response) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function wpFetchHtml(path: string, options?: WpFetchOptions): Promise<string | null> {
  const origin = getWpOrigin();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const response = await fetchWithRetry(
    `${origin}${normalized}`,
    {
      headers: { Accept: 'text/html' },
    },
    options,
  );
  if (!response) return null;
  try {
    return await response.text();
  } catch {
    return null;
  }
}
