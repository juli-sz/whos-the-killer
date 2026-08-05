// ─────────────────────────────────────────────────────────────────────────────
// Cliente REST de autenticacion/perfil.
// Origen: web/src/api.ts.
//
// Cambios respecto del original (ver MIGRATION-AUDIT.md §3):
//   · `import.meta.env` (exclusivo de Vite) → config inyectada
//   · `File` del DOM → `UploadableFile` (sirve File en web y {uri,...} en RN)
//   · `resolveAssetUrl` se movio a utils/helpers.ts (era un helper puro)
//
// Usa fetch/FormData, disponibles tanto en el navegador como en React Native.
// ─────────────────────────────────────────────────────────────────────────────

import type { AuthUser, ClientConfig, UploadableFile } from '../types';
import { resolveAssetUrl } from '../utils/helpers';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface GameClient {
  readonly baseUrl: string;
  register(username: string, password: string, displayName: string): Promise<AuthResponse>;
  login(username: string, password: string): Promise<AuthResponse>;
  me(token: string): Promise<{ user: AuthUser }>;
  uploadAvatar(token: string, file: UploadableFile): Promise<{ avatarUrl: string }>;
  /** Convierte una ruta relativa del backend en URL absoluta. */
  assetUrl(assetPath: string | null | undefined): string | null;
  health(): Promise<boolean>;
}

/**
 * Crea el cliente para un backend concreto.
 *
 * @example
 * // web: createGameClient({ baseUrl: import.meta.env.VITE_API_URL })
 * // mobile: createGameClient({ baseUrl: Constants.expoConfig.extra.apiUrl })
 */
export function createGameClient(config: ClientConfig): GameClient {
  const baseUrl = config.baseUrl.replace(/\/$/, '');

  async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> | undefined)
    };

    // Con FormData el runtime pone el Content-Type (incluye el boundary).
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    if (!isFormData) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, { ...options, headers });
    } catch {
      // fetch solo rechaza por fallo de red, no por status HTTP.
      throw new ApiError('No se pudo conectar con el servidor', 0);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message =
        (data as { error?: string } | null)?.error ?? `Error del servidor (${res.status})`;
      throw new ApiError(message, res.status);
    }
    return data as T;
  }

  return {
    baseUrl,

    register(username, password, displayName) {
      return request<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password, displayName })
      });
    },

    login(username, password) {
      return request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
    },

    me(token) {
      return request<{ user: AuthUser }>('/api/auth/me', {}, token);
    },

    uploadAvatar(token, file) {
      const form = new FormData();
      // React Native acepta {uri, name, type} donde el DOM espera un Blob;
      // el cast es el workaround estandar y es seguro en las dos plataformas.
      form.append('avatar', file as Blob);
      return request<{ avatarUrl: string }>(
        '/api/auth/avatar',
        { method: 'POST', body: form },
        token
      );
    },

    assetUrl(assetPath) {
      return resolveAssetUrl(baseUrl, assetPath);
    },

    async health() {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        return res.ok;
      } catch {
        return false;
      }
    }
  };
}
