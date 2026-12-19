import React from 'react';
import { Team } from '../data';
import { TeamBadge } from './TeamBadge';

interface TeamPillBarProps {
  teams: Team[];
  selectedTeamId: string;
  onSelect: (teamId: string) => void;
}

export const TeamPillBar: React.FC<TeamPillBarProps> = ({
  teams,
  selectedTeamId,
  onSelect,
}) => {
  return (
    <div
      className="flex items-center gap-2.5 overflow-x-auto py-1 scrollbar-hide"
      role="tablist"
      aria-label="Select IPL franchise"
    >
      {teams.map((team) => {
        const isActive = team.id === selectedTeamId;
        return (
          <button
            key={team.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(team.id)}
            className={`group flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold tracking-wide transition-colors duration-150 ${
              isActive
                ? 'bg-white text-[#0b1330] shadow-md'
                : 'bg-[#111a3d] text-slate-200 border border-[#223060] hover:bg-[#1a2757] hover:text-white'
            }`}
          >
            <TeamBadge
              shortName={team.shortName}
              color={team.color}
              secondaryColor={team.secondaryColor}
              size={24}
            />
            <span>{team.shortName}</span>
          </button>
        );
      })}
    </div>
  );
};
