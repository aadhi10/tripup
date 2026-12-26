import React from 'react';
import type { Friend } from '../types';

interface AvatarProps {
  friend?: Friend;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export const Avatar: React.FC<AvatarProps> = ({ friend, size = 'sm', className = '' }) => {
  return (
    <div
      title={friend?.name ?? 'Unknown'}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${SIZE_MAP[size]} ${className}`}
      style={{ backgroundColor: friend?.color ?? '#6B7280' }}
    >
      {friend?.initials ?? '?'}
    </div>
  );
};

interface AvatarStackProps {
  friends: Friend[];
  max?: number;
  size?: 'xs' | 'sm' | 'md';
}

export const AvatarStack: React.FC<AvatarStackProps> = ({ friends, max = 4, size = 'sm' }) => {
  const shown = friends.slice(0, max);
  const extra = friends.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((f) => (
        <Avatar key={f.id} friend={f} size={size} />
      ))}
      {extra > 0 && (
        <div
          className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#EAE5DD] font-semibold text-[#4A4950] ring-2 ring-white ${SIZE_MAP[size]}`}
        >
          +{extra}
        </div>
      )}
    </div>
  );
};
