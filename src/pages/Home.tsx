import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, ArrowUp, ArrowDown, Plane, Search, ArrowRight, ChevronDown } from 'lucide-react';
import {
  ALL_PLAYERS,
  IPL_TEAMS,
  PURSE_LIMIT_CR,
  PlayerStatus,
  Role,
  STATUS_BADGE_CLASSES,
  formatCr,
} from '../data';
import { TeamBadge } from '../components/TeamBadge';
import { TeamPillBar } from '../components/TeamPillBar';

type SubTab = 'overview' | 'new' | 'trades' | 'teams' | 'all';
type SortKey = 'rank' | 'name' | 'status' | 'role' | 'priceCr' | 'teamShortName';
type SortDir = 'asc' | 'desc';

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'new', label: 'New Buys' },
  { id: 'trades', label: 'Trades' },
  { id: 'teams', label: 'Teams' },
  { id: 'all', label: 'All Players' },
];

const ROLE_FILTERS: { id: Role | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All Roles' },
  { id: 'BAT', label: 'Batter' },
  { id: 'WK', label: 'Wicketkeeper' },
  { id: 'AR', label: 'All-Rounder' },
  { id: 'BOWL', label: 'Bowler' },
];

const STATUS_FILTERS: { id: PlayerStatus | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'Retained', label: 'Retained' },
  { id: 'New', label: 'New' },
  { id: 'Traded', label: 'Traded' },
];

const SortIcon: React.FC<{ active: boolean; dir: SortDir }> = ({ active, dir }) => {
  if (!active) return <ArrowUpDown size={13} className="opacity-45" aria-hidden="true" />;
  return dir === 'asc' ? (
    <ArrowUp size={13} className="text-[#f5c542]" aria-hidden="true" />
  ) : (
    <ArrowDown size={13} className="text-[#f5c542]" aria-hidden="true" />
  );
};

export default function Home() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SubTab>('teams');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('srh');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<PlayerStatus | 'ALL'>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('priceCr');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const selectedTeam = useMemo(
    () => IPL_TEAMS.find((t) => t.id === selectedTeamId) ?? IPL_TEAMS[0],
    [selectedTeamId]
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'priceCr' ? 'desc' : 'asc');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
  };

  const filteredTeamPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = selectedTeam.squad.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.roleLabel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'role') cmp = a.roleLabel.localeCompare(b.roleLabel);
      else if (sortKey === 'rank') cmp = a.rank - b.rank;
      else cmp = a.priceCr - b.priceCr;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [selectedTeam, search, roleFilter, statusFilter, sortKey, sortDir]);

  const filteredGlobalPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      activeTab === 'new'
        ? ALL_PLAYERS.filter((p) => p.status === 'New')
        : activeTab === 'trades'
          ? ALL_PLAYERS.filter((p) => p.status === 'Traded')
          : ALL_PLAYERS;

    const list = base.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (activeTab === 'all' && statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.teamShortName.toLowerCase().includes(q) &&
        !p.teamName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'role') cmp = a.roleLabel.localeCompare(b.roleLabel);
      else if (sortKey === 'teamShortName') cmp = a.teamShortName.localeCompare(b.teamShortName);
      else if (sortKey === 'rank') cmp = a.rank - b.rank;
      else cmp = a.priceCr - b.priceCr;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [activeTab, search, roleFilter, statusFilter, sortKey, sortDir]);

  const overviewStats = useMemo(() => {
    const totalSpent = IPL_TEAMS.reduce((acc, t) => acc + t.spentCr, 0);
    const totalBought = IPL_TEAMS.reduce((acc, t) => acc + t.bought, 0);
    const totalTraded = ALL_PLAYERS.filter((p) => p.status === 'Traded').length;
    const topNewBuys = [...ALL_PLAYERS]
      .filter((p) => p.status === 'New')
      .sort((a, b) => b.priceCr - a.priceCr)
      .slice(0, 10);
    const topTeams = [...IPL_TEAMS].sort((a, b) => b.spentCr - a.spentCr);
    return { totalSpent, totalBought, totalTraded, topNewBuys, topTeams };
  }, []);

  return (
    <div className="min-h-screen bg-[#050a24] text-slate-100">
      {/* Teal Auction Hero Banner matching TATA IPL Auction 2027 */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#1189a0] via-[#1ea8bf] to-[#117e9b]">
        {/* Crisp lightweight vector accents (zero blur/GPU cost) */}
        <svg
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-[520px] opacity-25 hidden sm:block"
          viewBox="0 0 520 200"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="430" cy="100" r="145" stroke="#c81e51" strokeWidth="44" opacity="0.55" />
          <circle cx="430" cy="100" r="102" stroke="#f5c542" strokeWidth="6" strokeDasharray="16 14" opacity="0.6" />
          <g transform="translate(260 32) rotate(-25)">
            <rect x="0" y="0" width="24" height="58" rx="6" fill="#9f1239" />
            <rect x="24" y="22" width="46" height="14" rx="4" fill="#9f1239" />
          </g>
          <g transform="translate(230 135) rotate(18)">
            <rect x="0" y="0" width="20" height="46" rx="5" fill="#9f1239" opacity="0.7" />
            <rect x="20" y="17" width="38" height="11" rx="3" fill="#9f1239" opacity="0.7" />
          </g>
        </svg>
        <svg
          className="pointer-events-none absolute inset-y-0 left-1/4 h-full w-64 opacity-20 hidden md:block"
          viewBox="0 0 240 200"
          fill="none"
          aria-hidden="true"
        >
          <g transform="translate(40 16) rotate(-32)">
            <rect x="0" y="0" width="18" height="42" rx="4" fill="#9f1239" />
            <rect x="18" y="16" width="36" height="10" rx="3" fill="#9f1239" />
          </g>
          <circle cx="140" cy="120" r="88" stroke="#0b5d73" strokeWidth="20" opacity="0.5" />
        </svg>

        <div className="relative mx-auto max-w-[1380px] px-4 pt-8 pb-0 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-2xl sm:text-4xl font-black tracking-tight text-white">
                <span>TATA IPL Auction</span>
                <span className="inline-flex items-center gap-1 text-[#f5c542]">
                  2027
                  <ChevronDown size={24} className="mt-1 opacity-80" aria-hidden="true" />
                </span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm font-medium text-white/85">
                Official 2027 franchise squads, purse breakdown, new buys &amp; interactive Playing XI builder.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/team/${selectedTeam.id}`)}
              className="inline-flex self-start sm:self-auto items-center gap-2 rounded-full bg-[#071133] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition-colors hover:bg-[#0e1c4d]"
            >
              <span>Open {selectedTeam.shortName} Squad Lab</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          {/* Banner sub-navigation */}
          <nav
            className="mt-6 flex items-center gap-5 sm:gap-8 overflow-x-auto scrollbar-hide"
            aria-label="Auction sections"
          >
            {SUB_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    resetFilters();
                  }}
                  className={`relative shrink-0 pb-3 text-sm font-bold transition-colors ${
                    active ? 'text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#f5c542]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {activeTab === 'teams' && (
          <>
            {/* Signature Team Selector Pill Bar */}
            <TeamPillBar
              teams={IPL_TEAMS}
              selectedTeamId={selectedTeamId}
              onSelect={(id) => {
                setSelectedTeamId(id);
                setSearch('');
              }}
            />

            {/* Team Detail Card */}
            <div className="overflow-hidden rounded-2xl border border-[#1e2b58] bg-[#0e1636] shadow-xl">
              {/* Card Header with Team Name + KPIs */}
              <div className="flex flex-col gap-5 border-b border-[#1e2b58] px-5 py-5 lg:flex-row lg:items-center lg:justify-between sm:px-6">
                <div className="flex items-center gap-3.5">
                  <TeamBadge
                    shortName={selectedTeam.shortName}
                    color={selectedTeam.color}
                    secondaryColor={selectedTeam.secondaryColor}
                    size={44}
                  />
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                      {selectedTeam.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-400">
                      {selectedTeam.squad.length} Players · Purse limit {formatCr(PURSE_LIMIT_CR)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:items-center sm:gap-10">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Spent
                    </p>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold tabular-nums text-white">
                      {formatCr(selectedTeam.spentCr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Bought
                    </p>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold tabular-nums text-white">
                      {selectedTeam.bought}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Overseas
                    </p>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold tabular-nums text-white">
                      {selectedTeam.overseasCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Remaining
                    </p>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold tabular-nums text-[#38bdf8]">
                      {formatCr(selectedTeam.remainingCr)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/team/${selectedTeam.id}`)}
                    className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#173b8f] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1f4eb8]"
                  >
                    <span>Build XI</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-col gap-3 border-b border-[#1e2b58]/70 bg-[#0b122d] px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_FILTERS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStatusFilter(s.id)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        statusFilter === s.id
                          ? 'bg-[#22b8cf] text-[#051029]'
                          : 'bg-[#141f47] text-slate-300 hover:bg-[#1c2b60] hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                  <span className="mx-1 hidden h-4 w-px bg-[#223060] sm:inline-block" />
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as Role | 'ALL')}
                    aria-label="Filter by role"
                    className="rounded-full border border-[#223060] bg-[#141f47] px-3 py-1 text-xs font-semibold text-slate-200 focus:border-[#22b8cf] focus:outline-none"
                  >
                    {ROLE_FILTERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Search ${selectedTeam.shortName} players...`}
                    className="w-full rounded-full border border-[#223060] bg-[#141f47] py-1.5 pl-9 pr-3 text-xs font-medium text-white placeholder-slate-400 focus:border-[#22b8cf] focus:outline-none"
                  />
                </div>
              </div>

              {/* Sortable Roster Table */}
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#1e2b58] bg-[#0c1433] text-xs font-semibold text-slate-300">
                      <th className="w-14 py-3.5 pl-6 pr-2">#</th>
                      <th className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('name')}
                          className="inline-flex items-center gap-1.5 hover:text-white"
                        >
                          Player <SortIcon active={sortKey === 'name'} dir={sortDir} />
                        </button>
                      </th>
                      <th className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('status')}
                          className="inline-flex items-center gap-1.5 hover:text-white"
                        >
                          Status <SortIcon active={sortKey === 'status'} dir={sortDir} />
                        </button>
                      </th>
                      <th className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => handleSort('role')}
                          className="inline-flex items-center gap-1.5 hover:text-white"
                        >
                          Role <SortIcon active={sortKey === 'role'} dir={sortDir} />
                        </button>
                      </th>
                      <th className="py-3.5 pl-3 pr-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('priceCr')}
                          className="inline-flex items-center justify-end gap-1.5 hover:text-white"
                        >
                          Price <SortIcon active={sortKey === 'priceCr'} dir={sortDir} />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a254d]">
                    {filteredTeamPlayers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-sm text-slate-400">
                          No players match your current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredTeamPlayers.map((player, idx) => (
                        <tr
                          key={player.id}
                          className="transition-colors hover:bg-[#141f47]/70"
                        >
                          <td className="py-4 pl-6 pr-2 text-sm font-medium tabular-nums text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-4 px-3">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                              {player.name}
                              {player.isOverseas && (
                                <Plane
                                  size={14}
                                  className="text-[#38bdf8] rotate-12"
                                  aria-label="Overseas player"
                                />
                              )}
                            </span>
                          </td>
                          <td className="py-4 px-3">
                            <span
                              className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                                STATUS_BADGE_CLASSES[player.status]
                              }`}
                            >
                              {player.status}
                            </span>
                          </td>
                          <td className="py-4 px-3 text-sm font-medium text-slate-200">
                            {player.roleLabel}
                          </td>
                          <td className="py-4 pl-3 pr-6 text-right text-sm font-bold tabular-nums text-white">
                            {player.priceDisplay}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Purse Spent
                </p>
                <p className="mt-1 text-2xl font-black tabular-nums text-white">
                  {formatCr(overviewStats.totalSpent)}
                </p>
                <p className="mt-1 text-xs text-slate-400">Across 10 franchises</p>
              </div>
              <div className="rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  New Players Bought
                </p>
                <p className="mt-1 text-2xl font-black tabular-nums text-[#34d399]">
                  {overviewStats.totalBought}
                </p>
                <p className="mt-1 text-xs text-slate-400">2027 Auction additions</p>
              </div>
              <div className="rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Trades Completed
                </p>
                <p className="mt-1 text-2xl font-black tabular-nums text-[#fb923c]">
                  {overviewStats.totalTraded}
                </p>
                <p className="mt-1 text-xs text-slate-400">Pre-auction player swaps</p>
              </div>
              <div className="rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Top Auction Buy
                </p>
                <p className="mt-1 text-2xl font-black tabular-nums text-[#f5c542]">
                  {overviewStats.topNewBuys[0]?.priceDisplay}
                </p>
                <p className="mt-1 truncate text-xs text-slate-300">
                  {overviewStats.topNewBuys[0]?.name} ({overviewStats.topNewBuys[0]?.teamShortName})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Franchise Purse Standings */}
              <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#1e2b58] bg-[#0e1636]">
                <div className="border-b border-[#1e2b58] px-5 py-4">
                  <h2 className="text-lg font-extrabold text-white">Franchise Purse Breakdown</h2>
                  <p className="text-xs text-slate-400">Click any franchise to inspect full squad</p>
                </div>
                <div className="divide-y divide-[#1a254d]">
                  {overviewStats.topTeams.map((team) => {
                    const pct = Math.min(100, (team.spentCr / PURSE_LIMIT_CR) * 100);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeamId(team.id);
                          setActiveTab('teams');
                        }}
                        className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#141f47]/70"
                      >
                        <TeamBadge
                          shortName={team.shortName}
                          color={team.color}
                          secondaryColor={team.secondaryColor}
                          size={34}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-white">
                              {team.name}
                            </span>
                            <span className="text-xs font-bold tabular-nums text-white">
                              {formatCr(team.spentCr)}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1a254d]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: team.color,
                              }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              {team.squad.length} players · {team.bought} bought · {team.overseasCount} OS
                            </span>
                            <span className="tabular-nums text-[#38bdf8]">
                              {formatCr(team.remainingCr)} left
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Top 10 New Buys */}
              <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#1e2b58] bg-[#0e1636]">
                <div className="border-b border-[#1e2b58] px-5 py-4">
                  <h2 className="text-lg font-extrabold text-white">Most Expensive New Buys</h2>
                  <p className="text-xs text-slate-400">Top 10 signings from the 2027 Auction</p>
                </div>
                <div className="divide-y divide-[#1a254d]">
                  {overviewStats.topNewBuys.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#141f47]/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-xs font-bold tabular-nums text-slate-400">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                            {p.name}
                            {p.isOverseas && (
                              <Plane size={12} className="shrink-0 text-[#38bdf8] rotate-12" />
                            )}
                          </p>
                          <p className="text-xs text-slate-400">
                            {p.teamShortName} · {p.roleLabel}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold tabular-nums text-[#f5c542]">
                        {p.priceDisplay}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {(activeTab === 'new' || activeTab === 'trades' || activeTab === 'all') && (
          <div className="overflow-hidden rounded-2xl border border-[#1e2b58] bg-[#0e1636] shadow-xl">
            <div className="flex flex-col gap-3 border-b border-[#1e2b58] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  {activeTab === 'new'
                    ? '2027 Auction New Buys'
                    : activeTab === 'trades'
                      ? '2027 Completed Trades'
                      : 'All IPL 2027 Players'}
                </h2>
                <p className="text-xs text-slate-400">
                  Showing {filteredGlobalPlayers.length} players
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTab === 'all' && (
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as PlayerStatus | 'ALL')}
                    aria-label="Filter by status"
                    className="rounded-full border border-[#223060] bg-[#141f47] px-3 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#22b8cf] focus:outline-none"
                  >
                    {STATUS_FILTERS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label === 'All' ? 'All Statuses' : s.label}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as Role | 'ALL')}
                  aria-label="Filter by role"
                  className="rounded-full border border-[#223060] bg-[#141f47] px-3 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#22b8cf] focus:outline-none"
                >
                  {ROLE_FILTERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <div className="relative w-full sm:w-60">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search player or team..."
                    className="w-full rounded-full border border-[#223060] bg-[#141f47] py-1.5 pl-9 pr-3 text-xs font-medium text-white placeholder-slate-400 focus:border-[#22b8cf] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#1e2b58] bg-[#0c1433] text-xs font-semibold text-slate-300">
                    <th className="w-14 py-3.5 pl-6 pr-2">#</th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('name')}
                        className="inline-flex items-center gap-1.5 hover:text-white"
                      >
                        Player <SortIcon active={sortKey === 'name'} dir={sortDir} />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('teamShortName')}
                        className="inline-flex items-center gap-1.5 hover:text-white"
                      >
                        Team <SortIcon active={sortKey === 'teamShortName'} dir={sortDir} />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('status')}
                        className="inline-flex items-center gap-1.5 hover:text-white"
                      >
                        Status <SortIcon active={sortKey === 'status'} dir={sortDir} />
                      </button>
                    </th>
                    <th className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('role')}
                        className="inline-flex items-center gap-1.5 hover:text-white"
                      >
                        Role <SortIcon active={sortKey === 'role'} dir={sortDir} />
                      </button>
                    </th>
                    <th className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('priceCr')}
                        className="inline-flex items-center justify-end gap-1.5 hover:text-white"
                      >
                        Price <SortIcon active={sortKey === 'priceCr'} dir={sortDir} />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a254d]">
                  {filteredGlobalPlayers.map((player, idx) => (
                    <tr
                      key={player.id}
                      className="transition-colors hover:bg-[#141f47]/70"
                    >
                      <td className="py-3.5 pl-6 pr-2 text-sm tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                          {player.name}
                          {player.isOverseas && (
                            <Plane
                              size={14}
                              className="text-[#38bdf8] rotate-12"
                              aria-label="Overseas player"
                            />
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTeamId(player.teamId);
                            setActiveTab('teams');
                          }}
                          className="inline-flex items-center gap-2 rounded-full bg-[#141f47] px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-[#1e2e66] hover:text-white"
                        >
                          <TeamBadge
                            shortName={player.teamShortName}
                            color={player.teamColor}
                            secondaryColor="#111827"
                            size={18}
                          />
                          <span>{player.teamShortName}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                            STATUS_BADGE_CLASSES[player.status]
                          }`}
                        >
                          {player.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-sm font-medium text-slate-200">
                        {player.roleLabel}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right text-sm font-bold tabular-nums text-white">
                        {player.priceDisplay}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
