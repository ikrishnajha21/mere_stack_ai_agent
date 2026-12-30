const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;

export const API_BASE_URL: string =
  viteEnv?.VITE_API_BASE_URL?.replace(/\/$/, '') || '';

export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError('Backend API is not configured. Set VITE_API_BASE_URL and restart Vite.');
  }

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The backend request was cancelled.');
    }
    throw new ApiError(
      'Unable to connect to the NIGHT SHIELD backend. Check that it is running and VITE_API_BASE_URL is correct.'
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      response.ok
        ? 'The backend returned an invalid response.'
        : `The backend request failed (${response.status}).`
    );
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : `The backend request failed (${response.status}).`;
    throw new ApiError(message);
  }

  if (!payload || typeof payload !== 'object') {
    throw new ApiError('The backend returned an invalid response.');
  }

  return payload as T;
}
