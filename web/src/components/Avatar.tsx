import React from 'react';
import { avatarColorFor, initialsFor } from '@wtk/shared';
import { gameClient } from '../platform';

interface AvatarProps {
  avatarUrl?: string | null;
  name: string;
  sizeClassName?: string;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ avatarUrl, name, sizeClassName = 'w-12 h-12', className = '' }) => {
  const resolved = gameClient.assetUrl(avatarUrl);
  const initials = initialsFor(name);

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
      className={`${sizeClassName} rounded-full flex items-center justify-center text-white font-black border-2 border-white shadow-md shrink-0 ${className}`}
      // El color sale del hash compartido, asi que un jugador se ve igual en web y mobile.
      style={{ backgroundColor: avatarColorFor(name) }}
    >
      {initials}
    </div>
  );
};
