import React from 'react';
import { User } from '../types';

export const Avatar: React.FC<{ user: Pick<User, 'name' | 'avatarUrl'>; size?: number; className?: string }> = ({ user, size = 36, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center rounded-full overflow-hidden bg-brand-yellow-100 text-brand-yellow-800 font-semibold shrink-0 ${className}`}
    style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
  >
    {user.avatarUrl ? (
      <img src={user.avatarUrl} className="w-full h-full object-cover" alt="" />
    ) : (
      (user.name || '?').trim().charAt(0).toUpperCase()
    )}
  </span>
);
