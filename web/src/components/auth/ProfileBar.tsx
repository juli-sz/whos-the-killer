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
    <div className="max-w-4xl mx-auto px-6 pt-6">
    <div className="flex items-center justify-between gap-4 bg-slate-900 rounded-2xl px-5 py-3 shadow-lg">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative group"
          title="Cambiar foto de perfil"
        >
          <Avatar avatarUrl={user.avatarUrl} name={user.displayName} sizeClassName="w-11 h-11" />
          <span className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity">
            {isUploading ? '…' : '✏️'}
          </span>
        </button>
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={handleFileChange} />
        <div className="flex flex-col">
          <span className="font-black text-white leading-tight">{user.displayName}</span>
          <span className="text-xs text-slate-400">@{user.username}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {uploadError && <span className="text-xs text-rose-400 font-bold">{uploadError}</span>}
        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs uppercase tracking-widest transition-colors border border-slate-600"
        >
          Salir
        </button>
      </div>
    </div>
    </div>
  );
};
