import React from 'react';

interface TeamBadgeProps {
  shortName: string;
  color: string;
  secondaryColor: string;
  size?: number;
  className?: string;
}

const BADGE_PALETTES: Record<string, { bg: string; ring: string; text: string; accent: string }> = {
  CSK: { bg: '#f9cd05', ring: '#004ba0', text: '#0a1647', accent: '#004ba0' },
  DC: { bg: '#17479e', ring: '#ef4444', text: '#ffffff', accent: '#ef4444' },
  GT: { bg: '#1b2640', ring: '#c5a55a', text: '#f4d98c', accent: '#c5a55a' },
  KKR: { bg: '#3b2163', ring: '#e8b931', text: '#f7d154', accent: '#e8b931' },
  LSG: { bg: '#0284c7', ring: '#f97316', text: '#ffffff', accent: '#f97316' },
  MI: { bg: '#004ba0', ring: '#d4af37', text: '#ffffff', accent: '#d4af37' },
  PBKS: { bg: '#d71920', ring: '#e5b85b', text: '#fff5d6', accent: '#e5b85b' },
  RR: { bg: '#e81b86', ring: '#1d4ed8', text: '#ffffff', accent: '#93c5fd' },
  RCB: { bg: '#a31621', ring: '#d4af37', text: '#f8d57e', accent: '#d4af37' },
  SRH: { bg: '#f26522', ring: '#18181b', text: '#ffffff', accent: '#fde047' },
};

export const TeamBadge: React.FC<TeamBadgeProps> = ({
  shortName,
  color,
  secondaryColor,
  size = 28,
  className = '',
}) => {
  const palette = BADGE_PALETTES[shortName] ?? {
    bg: color,
    ring: secondaryColor,
    text: '#ffffff',
    accent: secondaryColor,
  };

  const fontSize = shortName.length >= 4 ? 10 : shortName.length === 3 ? 11.5 : 13;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="19" fill={palette.ring} />
      <circle cx="20" cy="20" r="16.5" fill={palette.bg} />
      <path
        d="M8.5 14.5C11.5 9.5 16 7 20 7s8.5 2.5 11.5 7.5"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <text
        x="20"
        y="21.5"
        textAnchor="middle"
        dominantBaseline="middle"
        fill={palette.text}
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={fontSize}
        fontWeight="900"
        letterSpacing="0.02em"
      >
        {shortName}
      </text>
      <circle cx="20" cy="30.5" r="1.8" fill={palette.accent} />
    </svg>
  );
};
