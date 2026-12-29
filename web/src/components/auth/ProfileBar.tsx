import React, { useRef, useState } from 'react';
import type { AuthUser } from '@wtk/shared';
import { Avatar } from '../Avatar';

interface ProfileBarProps {
  user: AuthUser;
  // `uploadAvatar` de @wtk/shared devuelve la URL nueva, no void.
  onUploadAvatar: (file: File) => Promise<unknown>;
  onLogout: () => void;
}

export const ProfileBar: React.FC<ProfileBarProps> = ({ user, onUploadAvatar, onLogout }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setIsUploading(true);
    try {
      await onUploadAvatar(file);
    } catch {
      setUploadError('No se pudo subir la foto');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 pt-6">
      <div
        className="flex items-center justify-between gap-4 rounded-2xl px-4 py-3 shadow-lg"
        style={{ background: 'rgba(11,6,20,0.8)', border: '1px solid rgba(255,214,10,0.25)' }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]"
            aria-label="Cambiar foto de perfil"
            title="Cambiar foto de perfil"
          >
            <Avatar avatarUrl={user.avatarUrl} name={user.displayName} sizeClassName="w-10 h-10" />
            <span
              aria-hidden
              className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-sm text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {isUploading ? '…' : '✏️'}
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleFileChange}
            aria-label="Elegir foto de perfil"
          />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-bold leading-tight" style={{ color: 'var(--color-cream)' }}>{user.displayName}</span>
            <span className="truncate text-sm" style={{ color: 'rgba(248,245,255,0.75)' }}>@{user.username}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {uploadError && (
            <span role="alert" className="text-sm font-semibold" style={{ color: '#fca5a5' }}>
              {uploadError}
            </span>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-11 items-center rounded-xl px-4 text-xs font-bold uppercase tracking-[0.14em] transition-colors hover:bg-[rgba(255,214,10,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fff3a0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0614]"
            style={{ color: 'var(--color-gold-light)', border: '1px solid rgba(255,214,10,0.35)' }}
          >
            Salir
          </button>
        </div>
      </div>
    </div>
  );
};
