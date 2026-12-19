import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  GripVertical,
  Plane,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import html2canvas from 'html2canvas';
import {
  IPL_TEAMS,
  Player,
  Role,
  SAVED_PRESETS_INDEX_KEY,
  STATUS_BADGE_CLASSES,
  SavedPreset,
  Team,
  formatCr,
  savedPresetKey,
  teamDraftKey,
} from '../data';
import { TeamBadge } from '../components/TeamBadge';
import { TeamPillBar } from '../components/TeamPillBar';
import { PlayerAvatar } from '../components/PlayerAvatar';

const ROLE_FILTERS: { id: Role | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'BAT', label: 'BAT' },
  { id: 'WK', label: 'WK' },
  { id: 'AR', label: 'AR' },
  { id: 'BOWL', label: 'BOWL' },
];

const ROLE_PILL_CLASSES: Record<Role, string> = {
  BAT: 'bg-blue-500/20 text-blue-200',
  BOWL: 'bg-red-500/20 text-red-200',
  AR: 'bg-purple-500/20 text-purple-200',
  WK: 'bg-emerald-500/20 text-emerald-200',
};

const downloadTextFile = (filename: string, contents: string, mime: string) => {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

interface SortablePlayerCardProps {
  player: Player;
  index: number;
  onRemove: (p: Player) => void;
}

const SortablePlayerCard: React.FC<SortablePlayerCardProps> = React.memo(
  ({ player, index, onRemove }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
      useSortable({ id: player.id });

    const style: React.CSSProperties = {
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 30 : undefined,
    };

    return (
      <div
        ref={setNodeRef}
        style={style}
        className={`group relative flex flex-col items-center rounded-xl border bg-[#071813]/85 p-3 text-center transition-colors ${
          isDragging
            ? 'border-[#f5c542] shadow-2xl'
            : 'border-white/15 hover:border-emerald-300/60'
        }`}
      >
        <button
          type="button"
          onClick={() => onRemove(player)}
          aria-label={`Remove ${player.name} from XI`}
          title="Remove from XI"
          className="absolute top-1.5 left-1.5 rounded-full bg-red-600/85 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:bg-red-500"
        >
          <Trash2 size={12} />
        </button>

        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${player.name}`}
          title="Drag to reorder"
          className="absolute top-1.5 right-1.5 cursor-grab rounded p-1 text-white/55 hover:text-white active:cursor-grabbing"
        >
          <GripVertical size={15} />
        </button>

        <div className="relative mb-2 mt-1">
          <PlayerAvatar name={player.name} role={player.role} size="md" />
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#071813] bg-emerald-500 text-[10px] font-black text-[#041f15] tabular-nums">
            {index + 1}
          </span>
        </div>

        <p className="w-full truncate text-xs font-extrabold text-white">
          {player.name}
        </p>

        <div className="mt-1 flex items-center justify-center gap-1.5">
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ROLE_PILL_CLASSES[player.role]}`}
          >
            {player.role}
          </span>
          {player.isOverseas && (
            <Plane size={11} className="text-[#38bdf8] rotate-12" aria-label="Overseas" />
          )}
        </div>

        <p className="mt-1 text-[10px] font-semibold tabular-nums text-emerald-200/80">
          {player.priceDisplay}
        </p>
      </div>
    );
  }
);

export default function TeamBuilder() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const team: Team = useMemo(
    () => IPL_TEAMS.find((t) => t.id === teamId) ?? IPL_TEAMS[0],
    [teamId]
  );

  const [playingXI, setPlayingXI] = useState<Player[]>([]);
  const [impactPlayer, setImpactPlayer] = useState<Player | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | 'ALL'>('ALL');
  const [benchSearch, setBenchSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

  const pitchRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = (message: string, type: 'error' | 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (teamId && !IPL_TEAMS.some((t) => t.id === teamId)) {
      navigate('/team/csk', { replace: true });
      return;
    }

    const presetId = searchParams.get('preset');
    const raw = presetId
      ? localStorage.getItem(savedPresetKey(presetId))
      : localStorage.getItem(teamDraftKey(team.id));

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<SavedPreset>;
        const validIds = new Map(team.squad.map((p) => [p.id, p]));
        const restoredXI = (parsed.playingXI ?? [])
          .map((p) => validIds.get(p.id))
          .filter((p): p is Player => Boolean(p));
        const restoredImpact = parsed.impactPlayer
          ? (validIds.get(parsed.impactPlayer.id) ?? null)
          : null;
        setPlayingXI(restoredXI);
        setImpactPlayer(restoredImpact);
      } catch {
        setPlayingXI([]);
        setImpactPlayer(null);
      }
    } else {
      setPlayingXI([]);
      setImpactPlayer(null);
    }

    setRoleFilter('ALL');
    setBenchSearch('');
  }, [teamId, team, searchParams, navigate]);

  // Auto-save working draft cleanly
  useEffect(() => {
    const draft = { teamId: team.id, playingXI, impactPlayer };
    try {
      localStorage.setItem(teamDraftKey(team.id), JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [team.id, playingXI, impactPlayer]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const selectedIds = useMemo(() => {
    const set = new Set(playingXI.map((p) => p.id));
    if (impactPlayer) set.add(impactPlayer.id);
    return set;
  }, [playingXI, impactPlayer]);

  const bench = useMemo(
    () => team.squad.filter((p) => !selectedIds.has(p.id)),
    [team.squad, selectedIds]
  );

  const filteredBench = useMemo(() => {
    const q = benchSearch.trim().toLowerCase();
    return bench.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [bench, roleFilter, benchSearch]);

  const overseasCount = useMemo(
    () => playingXI.filter((p) => p.isOverseas).length,
    [playingXI]
  );

  const wkCount = useMemo(
    () => playingXI.filter((p) => p.role === 'WK').length,
    [playingXI]
  );

  const xiValueCr = useMemo(
    () =>
      playingXI.reduce((sum, p) => sum + p.priceCr, 0) +
      (impactPlayer ? impactPlayer.priceCr : 0),
    [playingXI, impactPlayer]
  );

  const addToXI = (player: Player) => {
    if (playingXI.length >= 11 && impactPlayer) {
      notify('Squad full (11 Playing XI + 1 Impact Player).', 'error');
      return;
    }

    if (playingXI.length >= 11) {
      if (overseasCount === 4 && player.isOverseas) {
        notify('Impact Player must be Indian when 4 overseas players are in the XI.', 'error');
        return;
      }
      setImpactPlayer(player);
      return;
    }

    if (player.isOverseas) {
      if (overseasCount >= 4) {
        notify('Maximum 4 overseas players allowed in the Playing XI.', 'error');
        return;
      }
      if (overseasCount === 3 && impactPlayer?.isOverseas) {
        notify('Remove the overseas Impact Player before adding a 4th overseas starter.', 'error');
        return;
      }
    }

    setPlayingXI((prev) => [...prev, player]);
  };

  const removeFromXI = (player: Player) => {
    setPlayingXI((prev) => prev.filter((p) => p.id !== player.id));
  };

  const clearXI = () => {
    setPlayingXI([]);
    setImpactPlayer(null);
    notify('Cleared Playing XI and Impact Player.', 'success');
  };

  const autoFillTopXI = () => {
    const picked: Player[] = [];
    let os = 0;

    // Guarantee at least one WK first
    const wk = team.squad.find((p) => p.role === 'WK' && (!p.isOverseas || os < 4));
    if (wk) {
      picked.push(wk);
      if (wk.isOverseas) os += 1;
    }

    for (const p of team.squad) {
      if (picked.length >= 11) break;
      if (picked.some((x) => x.id === p.id)) continue;
      if (p.isOverseas && os >= 4) continue;
      picked.push(p);
      if (p.isOverseas) os += 1;
    }

    const remaining = team.squad.find(
      (p) => !picked.some((x) => x.id === p.id) && (os < 4 || !p.isOverseas)
    );

    setPlayingXI(picked);
    setImpactPlayer(remaining ?? null);
    notify(`Auto-filled ${team.shortName} XI by highest auction value.`, 'success');
  };

  const savePreset = () => {
    if (playingXI.length === 0) {
      notify('Add at least one player before saving a preset.', 'error');
      return;
    }

    const preset: SavedPreset = {
      id: `${team.id}_${Date.now()}`,
      teamId: team.id,
      teamShortName: team.shortName,
      savedAt: Date.now(),
      playingXI,
      impactPlayer,
    };

    try {
      localStorage.setItem(savedPresetKey(preset.id), JSON.stringify(preset));
      const rawIndex = localStorage.getItem(SAVED_PRESETS_INDEX_KEY);
      const index: string[] = rawIndex ? JSON.parse(rawIndex) : [];
      index.unshift(preset.id);
      localStorage.setItem(
        SAVED_PRESETS_INDEX_KEY,
        JSON.stringify(Array.from(new Set(index)).slice(0, 100))
      );
      downloadTextFile(
        `ipl2027_${team.shortName}_${new Date(preset.savedAt).toISOString().slice(0, 10)}.json`,
        JSON.stringify(preset, null, 2),
        'application/json'
      );
      notify('Preset saved & downloaded as JSON.', 'success');
    } catch {
      notify('Failed to save preset.', 'error');
    }
  };

  const exportImage = async () => {
    if (!pitchRef.current || exporting) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(pitchRef.current, {
        backgroundColor: '#0a3320',
        scale: 2,
        logging: false,
        useCORS: true,
      });
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `IPL_2027_${team.shortName}_XI.png`;
      link.click();
      notify('Exported Playing XI image.', 'success');
    } catch {
      notify('Could not export image.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setPlayingXI((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return items;
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  return (
    <div className="min-h-screen bg-[#050a24] text-slate-100">
      {/* Notification Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-16 right-4 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow-2xl ${
            toast.type === 'error'
              ? 'bg-red-600 text-white'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Compact Teal Team Header */}
      <section className="border-b border-white/10 bg-gradient-to-r from-[#1189a0] via-[#1aa2b8] to-[#0f6e8a]">
        <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3.5">
              <TeamBadge
                shortName={team.shortName}
                color={team.color}
                secondaryColor={team.secondaryColor}
                size={46}
              />
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {team.name}{' '}
                  <span className="text-[#f5c542]">Squad Lab</span>
                </h1>
                <p className="text-xs font-medium text-white/85">
                  Drag to reorder batting order · 11 starters + 1 Impact Player · Auto-saved locally
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={autoFillTopXI}
                className="rounded-xl bg-[#071133]/80 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#071133]"
              >
                Auto-Fill XI
              </button>
              <button
                type="button"
                onClick={savePreset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5c542] px-4 py-2 text-xs font-extrabold text-[#0b1330] transition-colors hover:bg-[#ffd45c]"
              >
                <Save size={15} />
                <span>Save Preset</span>
              </button>
              <button
                type="button"
                onClick={exportImage}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0b1330] transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                <Download size={15} />
                <span>{exporting ? 'Exporting...' : 'Export PNG'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1380px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        {/* Team Switcher Pill Bar */}
        <TeamPillBar
          teams={IPL_TEAMS}
          selectedTeamId={team.id}
          onSelect={(id) => navigate(`/team/${id}`)}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Bench Panel */}
          <aside className="flex h-[520px] flex-col overflow-hidden rounded-2xl border border-[#1e2b58] bg-[#0e1636] lg:col-span-4 lg:h-[760px]">
            <div className="flex items-center justify-between border-b border-[#1e2b58] px-4 py-3.5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Users size={17} className="text-[#22b8cf]" />
                <span>Squad Bench</span>
                <span className="rounded-full bg-[#1a254d] px-2 py-0.5 text-xs tabular-nums text-slate-300">
                  {bench.length}
                </span>
              </h2>
              <button
                type="button"
                onClick={clearXI}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200"
              >
                <RotateCcw size={13} />
                <span>Clear</span>
              </button>
            </div>

            <div className="space-y-2.5 border-b border-[#1e2b58] bg-[#0b122d] p-3">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={benchSearch}
                  onChange={(e) => setBenchSearch(e.target.value)}
                  placeholder="Search squad..."
                  className="w-full rounded-lg border border-[#223060] bg-[#141f47] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-400 focus:border-[#22b8cf] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {ROLE_FILTERS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                      roleFilter === r.id
                        ? 'bg-white text-[#0b1330]'
                        : 'bg-[#141f47] text-slate-300 hover:bg-[#1d2c5e] hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="custom-scrollbar flex-1 space-y-2 overflow-y-auto p-3">
              {filteredBench.length === 0 ? (
                <div className="flex h-32 flex-col items-center justify-center text-xs text-slate-400">
                  No remaining players match this filter.
                </div>
              ) : (
                filteredBench.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#1a254d] bg-[#111b40] p-2.5 transition-colors hover:border-[#2b3f7d] hover:bg-[#152250]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlayerAvatar name={player.name} role={player.role} size="sm" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold text-white">
                          <span className="truncate">{player.name}</span>
                          {player.isOverseas && (
                            <Plane
                              size={11}
                              className="shrink-0 text-[#38bdf8] rotate-12"
                              aria-label="Overseas"
                            />
                          )}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ROLE_PILL_CLASSES[player.role]}`}
                          >
                            {player.role}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGE_CLASSES[player.status]}`}
                          >
                            {player.status}
                          </span>
                          <span className="text-[11px] font-bold tabular-nums text-slate-300">
                            {player.priceDisplay}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToXI(player)}
                      title={playingXI.length >= 11 ? 'Set as Impact Player' : 'Add to XI'}
                      aria-label={`Add ${player.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-[#04241a]"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Right: KPI Strip + Pitch Canvas */}
          <section className="flex flex-col gap-4 lg:col-span-8">
            {/* Live XI Stats Bar */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Playing XI
                </p>
                <p className="mt-0.5 text-xl font-black tabular-nums text-white">
                  {playingXI.length}
                  <span className="text-sm font-semibold text-slate-400"> / 11</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Overseas
                </p>
                <p
                  className={`mt-0.5 text-xl font-black tabular-nums ${
                    overseasCount >= 4 ? 'text-[#f5c542]' : 'text-white'
                  }`}
                >
                  {overseasCount}
                  <span className="text-sm font-semibold text-slate-400"> / 4</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Keepers
                </p>
                <p
                  className={`mt-0.5 text-xl font-black tabular-nums ${
                    playingXI.length === 11 && wkCount === 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {wkCount}
                  <span className="text-sm font-semibold text-slate-400"> min 1</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  XI + Impact Value
                </p>
                <p className="mt-0.5 text-xl font-black tabular-nums text-[#38bdf8]">
                  {formatCr(xiValueCr)}
                </p>
              </div>
            </div>

            {playingXI.length === 11 && wkCount === 0 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
                <AlertCircle size={16} className="shrink-0" />
                <span>Your Playing XI does not have a wicketkeeper yet. Consider adding one.</span>
              </div>
            )}

            {/* Pitch Canvas */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <div
                ref={pitchRef}
                className="pitch-surface relative flex min-h-[580px] flex-col overflow-hidden rounded-2xl border border-emerald-500/30 p-5 shadow-2xl"
              >
                {/* Crisp inner 30-yard circle & pitch strip */}
                <div className="pointer-events-none absolute top-1/2 left-1/2 h-[68%] w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border border-emerald-200/25" />
                <div className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-24 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-amber-200/30 bg-[#e6c97a]/10" />

                {/* Pitch header */}
                <div className="relative z-10 mb-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <TeamBadge
                      shortName={team.shortName}
                      color={team.color}
                      secondaryColor={team.secondaryColor}
                      size={40}
                    />
                    <div>
                      <h2 className="text-xl font-black tracking-tight text-white">
                        {team.shortName} <span className="text-[#f5c542]">XI</span>
                      </h2>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-100/80">
                        TATA IPL 2027 · Tactics View
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-xs font-bold tabular-nums text-white">
                    {formatCr(xiValueCr)}
                  </span>
                </div>

                {/* Sortable XI Grid */}
                <div className="relative z-10 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  <SortableContext
                    items={playingXI.map((p) => p.id)}
                    strategy={rectSortingStrategy}
                  >
                    {playingXI.map((player, index) => (
                      <SortablePlayerCard
                        key={player.id}
                        player={player}
                        index={index}
                        onRemove={removeFromXI}
                      />
                    ))}
                  </SortableContext>

                  {playingXI.length < 11 &&
                    Array.from({ length: 11 - playingXI.length }).map((_, i) => (
                      <div
                        key={`empty-${i}`}
                        className="flex min-h-[132px] flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-black/15 p-3 text-center"
                      >
                        <span className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-white/30 text-sm font-black tabular-nums text-white/50">
                          {playingXI.length + i + 1}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                          Open Slot
                        </span>
                      </div>
                    ))}

                  {/* 12th Impact Player Slot */}
                  {impactPlayer ? (
                    <div
                      onClick={() => setImpactPlayer(null)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setImpactPlayer(null);
                        }
                      }}
                      title="Click to remove Impact Player"
                      className="group relative flex min-h-[132px] flex-col items-center justify-center rounded-xl border-2 border-[#f5c542] bg-[#5c3208]/90 p-3 text-center transition-colors hover:bg-[#703d0a]"
                    >
                      <span className="absolute top-1.5 left-1.5 rounded bg-[#f5c542] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#0b1330]">
                        Impact
                      </span>
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-red-600/85 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Trash2 size={11} />
                      </span>
                      <div className="mb-1.5 mt-3">
                        <PlayerAvatar name={impactPlayer.name} role={impactPlayer.role} size="md" />
                      </div>
                      <p className="w-full truncate text-xs font-extrabold text-white">
                        {impactPlayer.name}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ROLE_PILL_CLASSES[impactPlayer.role]}`}
                        >
                          {impactPlayer.role}
                        </span>
                        {impactPlayer.isOverseas && (
                          <Plane size={11} className="text-[#38bdf8] rotate-12" />
                        )}
                      </div>
                      <p className="mt-1 text-[10px] font-semibold tabular-nums text-amber-200">
                        {impactPlayer.priceDisplay}
                      </p>
                    </div>
                  ) : (
                    <div className="flex min-h-[132px] flex-col items-center justify-center rounded-xl border border-dashed border-[#f5c542]/50 bg-[#3a2204]/25 p-3 text-center">
                      <span className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-[#f5c542]/60 text-sm font-black text-[#f5c542]/80">
                        12
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#f5c542]/80">
                        Impact Slot
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </DndContext>
          </section>
        </div>
      </main>
    </div>
  );
}
