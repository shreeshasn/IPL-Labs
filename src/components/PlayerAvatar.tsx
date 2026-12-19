import React from 'react';
import { Role } from '../data';

interface PlayerAvatarProps {
  name: string;
  role: Role;
  size?: 'sm' | 'md' | 'lg';
}

const ROLE_COLORS: Record<Role, string> = {
  BAT: 'from-[#1d4ed8] to-[#0f255e] text-blue-100 border-blue-400/40',
  BOWL: 'from-[#b91c1c] to-[#450a0a] text-red-100 border-red-400/40',
  AR: 'from-[#6d28d9] to-[#2e1065] text-purple-100 border-purple-400/40',
  WK: 'from-[#047857] to-[#022c22] text-emerald-100 border-emerald-400/40',
};

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  role,
  size = 'md',
}) => {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border bg-gradient-to-br font-black tracking-tight select-none ${ROLE_COLORS[role]} ${SIZE_CLASSES[size]}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};
