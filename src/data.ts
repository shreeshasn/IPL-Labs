import teams2027 from './data/teams2027.json';

export type Role = 'BAT' | 'BOWL' | 'AR' | 'WK';
export type PlayerStatus = 'Retained' | 'New' | 'Traded';

export interface Player {
  id: string;
  rank: number;
  name: string;
  status: PlayerStatus;
  roleLabel: string;
  role: Role;
  priceCr: number;
  priceDisplay: string;
  isOverseas: boolean;
  imageId?: string;
}

export interface Team {
  id: string;
  shortName: string;
  name: string;
  color: string;
  secondaryColor: string;
  pillBg: string;
  pillText: string;
  spentCr: number;
  bought: number;
  overseasCount: number;
  remainingCr: number;
  squad: Player[];
}

export const PURSE_LIMIT_CR = 130;

export const IPL_TEAMS: Team[] = teams2027 as Team[];

export const getTeamById = (id?: string): Team | undefined =>
  IPL_TEAMS.find((t) => t.id === id);

export const formatCr = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  return `₹${Number.isInteger(rounded) ? rounded : rounded.toString()} Cr`;
};

export interface AllPlayerRow extends Player {
  teamId: string;
  teamShortName: string;
  teamName: string;
  teamColor: string;
}

export const ALL_PLAYERS: AllPlayerRow[] = IPL_TEAMS.flatMap((team) =>
  team.squad.map((player) => ({
    ...player,
    teamId: team.id,
    teamShortName: team.shortName,
    teamName: team.name,
    teamColor: team.color,
  }))
);

export const ROLE_FULL_LABEL: Record<Role, string> = {
  BAT: 'Batter',
  BOWL: 'Bowler',
  AR: 'All-Rounder',
  WK: 'Wicketkeeper',
};

export const STATUS_BADGE_CLASSES: Record<PlayerStatus, string> = {
  Retained: 'bg-[#1e3a8a]/80 text-[#93c5fd] border border-[#3b82f6]/35',
  New: 'bg-[#065f46]/80 text-[#6ee7b7] border border-[#10b981]/35',
  Traded: 'bg-[#7c2d12]/80 text-[#fdba74] border border-[#f97316]/35',
};

export const SAVED_PRESETS_INDEX_KEY = 'ipl2027_saved_presets_index';
export const savedPresetKey = (id: string) => `ipl2027_saved_preset_${id}`;
export const teamDraftKey = (teamId: string) => `ipl2027_draft_${teamId}`;

export interface SavedPreset {
  id: string;
  teamId: string;
  teamShortName: string;
  name?: string;
  savedAt: number;
  playingXI: Player[];
  impactPlayer: Player | null;
}
