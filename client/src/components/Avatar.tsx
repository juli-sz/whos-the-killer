import React from 'react';
import { resolveAssetUrl } from '../api';

interface AvatarProps {
  avatarUrl?: string | null;
  name: string;
  sizeClassName?: string;
  className?: string;
}

const COLORS = ['bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-violet-500', 'bg-teal-500'];

function colorFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

export const Avatar: React.FC<AvatarProps> = ({ avatarUrl, name, sizeClassName = 'w-12 h-12', className = '' }) => {
  const resolved = resolveAssetUrl(avatarUrl);
  const initials = name.trim().slice(0, 2).toUpperCase() || '??';

  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className={`${sizeClassName} rounded-full object-cover border-2 border-white shadow-md shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClassName} rounded-full flex items-center justify-center text-white font-black border-2 border-white shadow-md shrink-0 ${colorFor(name)} ${className}`}
    >
      {initials}
    </div>
  );
};
