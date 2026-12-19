import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FolderOpen, Trash2 } from 'lucide-react';
import {
  IPL_TEAMS,
  SAVED_PRESETS_INDEX_KEY,
  SavedPreset,
  formatCr,
  savedPresetKey,
} from '../data';
import { TeamBadge } from '../components/TeamBadge';

const loadIndex = (): string[] => {
  try {
    const raw = localStorage.getItem(SAVED_PRESETS_INDEX_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

const loadPreset = (id: string): SavedPreset | null => {
  try {
    const raw = localStorage.getItem(savedPresetKey(id));
    return raw ? (JSON.parse(raw) as SavedPreset) : null;
  } catch {
    return null;
  }
};

export default function Presets() {
  const navigate = useNavigate();
  const [ids, setIds] = useState<string[]>(() => loadIndex());

  const presets = useMemo(
    () => ids.map((id) => loadPreset(id)).filter((p): p is SavedPreset => Boolean(p)),
    [ids]
  );

  const removePreset = (id: string) => {
    localStorage.removeItem(savedPresetKey(id));
    const next = ids.filter((x) => x !== id);
    localStorage.setItem(SAVED_PRESETS_INDEX_KEY, JSON.stringify(next));
    setIds(next);
  };

  return (
    <div className="min-h-screen bg-[#050a24] text-slate-100">
      <section className="border-b border-white/10 bg-gradient-to-r from-[#1189a0] via-[#1aa2b8] to-[#0f6e8a]">
        <div className="mx-auto max-w-[1380px] px-4 py-7 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Saved <span className="text-[#f5c542]">2027 Lineups</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-white/85">
            Your locally saved Playing XIs and Impact Player presets.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8">
        {presets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#1e2b58] bg-[#0e1636] px-6 py-16 text-center">
            <FolderOpen size={40} className="mb-3 text-slate-400" />
            <h2 className="text-lg font-extrabold text-white">No saved lineups yet</h2>
            <p className="mt-1 max-w-md text-sm text-slate-400">
              Head to the Squad Lab, build your Playing XI, and click Save Preset to keep it here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/team/csk')}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#22b8cf] px-5 py-2.5 text-sm font-bold text-[#051029] hover:bg-[#3cc9de]"
            >
              <span>Open Squad Lab</span>
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {presets.map((preset) => {
              const team = IPL_TEAMS.find((t) => t.id === preset.teamId);
              const totalCr =
                (preset.playingXI ?? []).reduce((sum, p) => sum + (p.priceCr ?? 0), 0) +
                (preset.impactPlayer?.priceCr ?? 0);

              return (
                <div
                  key={preset.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#1e2b58] bg-[#0e1636] p-5"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      {team && (
                        <TeamBadge
                          shortName={team.shortName}
                          color={team.color}
                          secondaryColor={team.secondaryColor}
                          size={40}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-extrabold text-white">
                          {team?.name ?? preset.teamShortName}
                        </h2>
                        <p className="text-xs text-slate-400">
                          {new Date(preset.savedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-[#0a112b] px-3 py-2 text-xs">
                      <span className="font-semibold text-slate-300">
                        XI: {preset.playingXI?.length ?? 0} · Impact:{' '}
                        <span className="text-[#f5c542]">
                          {preset.impactPlayer ? preset.impactPlayer.name : 'None'}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-[#38bdf8]">
                        {formatCr(totalCr)}
                      </span>
                    </div>

                    <ol className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-200">
                      {(preset.playingXI ?? []).slice(0, 11).map((pl, idx) => (
                        <li key={pl.id} className="truncate">
                          <span className="tabular-nums text-slate-500">{idx + 1}. </span>
                          {pl.name}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/team/${preset.teamId}?preset=${encodeURIComponent(preset.id)}`)
                      }
                      className="flex-1 rounded-xl bg-[#173b8f] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1f4eb8]"
                    >
                      Load in Squad Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => removePreset(preset.id)}
                      aria-label="Delete preset"
                      className="rounded-xl border border-[#263466] bg-[#141f47] p-2 text-rose-300 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
