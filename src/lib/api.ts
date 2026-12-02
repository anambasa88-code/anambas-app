// src/lib/api.ts
const BASE_URL = ''; // kosong karena kita panggil /api/... langsung (same origin)

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('bs_token') : null;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    let data: any;
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      throw new Error(data.message || `Error ${response.status}`);
    }

    return data as T;
  } catch (error) {
    console.error(`API error di ${endpoint}:`, error);
    throw error; // biar bisa ditangkap di component dengan try/catch
  }
}

// Helper biar lebih singkat dipakai
export const get = <T = any>(endpoint: string): Promise<T> =>
  apiFetch<T>(endpoint, { method: 'GET' });

export const post = <T = any, B = unknown>(endpoint: string, body?: B): Promise<T> =>
  apiFetch<T>(endpoint, { method: 'POST', body: JSON.stringify(body) });

export const put = <T = any, B = unknown>(endpoint: string, body?: B): Promise<T> =>
  apiFetch<T>(endpoint, { method: 'PUT', body: JSON.stringify(body) });
