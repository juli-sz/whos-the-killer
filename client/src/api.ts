import type { AuthUser } from '../../shared/types';

const explicitApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const socketUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;

export const API_BASE = explicitApiUrl || socketUrl || (import.meta.env.DEV ? 'http://localhost:3002' : '');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { ...(options.headers as Record<string, string> | undefined) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'Error de red', res.status);
  }
  return data as T;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function registerRequest(username: string, password: string, displayName: string) {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, displayName })
  });
}

export function loginRequest(username: string, password: string) {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  });
}

export function meRequest(token: string) {
  return request<{ user: AuthUser }>('/api/auth/me', {}, token);
}

export function uploadAvatarRequest(token: string, file: File) {
  const form = new FormData();
  form.append('avatar', file);
  return request<{ avatarUrl: string }>('/api/auth/avatar', { method: 'POST', body: form }, token);
}

/** Los avatares llegan como rutas relativas (/uploads/x.png) servidas por el backend, no por Vite */
export function resolveAssetUrl(assetPath: string | null | undefined): string | null {
  if (!assetPath) return null;
  return assetPath.startsWith('http') ? assetPath : `${API_BASE}${assetPath}`;
}
