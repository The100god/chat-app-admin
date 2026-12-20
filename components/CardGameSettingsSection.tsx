"use client";

import React, { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { Save, CheckCircle2, RotateCcw, Ban, Sparkles } from "lucide-react";

export default function CardGameSettingsSection() {
  const [game, setGame] = useState<any>(null);
  const [draft, setDraft] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [changelog, setChangelog] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const flash = (text: string, type: "ok" | "err" = "ok") => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = async () => {
    try {
      const games = await adminApi.getCardGames();
      const g = games.find((x) => x.key === "match_draw") || games[0];
      if (!g) return;
      setGame(g);
      setDraft(
        g.draft || {
          title: g.title,
          description: g.description,
          enabled: g.enabled,
          lobbyVisible: g.lobbyVisible,
          sortOrder: g.sortOrder,
          rules: g.rules,
          rewardsConfig: g.rewardsConfig,
          unlockRules: g.unlockRules,
          levelThresholds: g.levelThresholds,
        }
      );
      const [v, m] = await Promise.all([
        adminApi.getCardGameVersions(g.key),
        adminApi.getCardMatches({ page: 1 }),
      ]);
      setVersions(v);
      setMatches(m.matches || []);
    } catch (e: any) {
      flash(e.message || "Failed to load card game settings", "err");
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!draft) return null;

  const updateRule = (key: string, value: any) =>
    setDraft((d: any) => ({ ...d, rules: { ...(d?.rules || {}), [key]: value } }));

  const handleSaveDraft = async () => {
    setBusy(true);
    try {
      await adminApi.saveCardGameDraft(game.key, draft);
      flash("Match & Draw draft saved.");
      await load();
    } catch (e: any) {
      flash(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setBusy(true);
    try {
      await adminApi.saveCardGameDraft(game.key, draft);
      await adminApi.publishCardGame(game.key, changelog || "Updated Match & Draw rules");
      setChangelog("");
      flash("Published new Match & Draw version!");
      await load();
    } catch (e: any) {
      flash(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (version: number) => {
    setBusy(true);
    try {
      await adminApi.rollbackCardGameVersion(game.key, version);
      flash(`Rolled back Match & Draw to v${version}`);
      await load();
    } catch (e: any) {
      flash(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const handleInvalidate = async (matchId: string) => {
    const reason = prompt("Reason for invalidating this match:");
    if (!reason) return;
    try {
      await adminApi.invalidateCardMatch(matchId, reason);
      flash("Match invalidated and audited.");
      await load();
    } catch (e: any) {
      flash(e.message, "err");
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6 border border-white/[0.08] space-y-5 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Card Games — Match & Draw Settings (v{game?.configVersion || 1})
            </h3>
            <p className="text-xs text-zinc-400">
              Engine-fixed: Standard 52-card deck · CSPRNG Fisher–Yates shuffle · Private 2-player rooms.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Changelog..."
            value={changelog}
            onChange={(e) => setChangelog(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-xs text-white outline-none"
          />
          <button
            onClick={handleSaveDraft}
            disabled={busy}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button
            onClick={handlePublish}
            disabled={busy}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`p-2.5 rounded-xl text-xs border ${
            msg.type === "ok"
              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              : "bg-rose-500/15 text-rose-300 border-rose-500/30"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className="text-zinc-200">Enabled</span>
            <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
            <span className="text-zinc-200">Visible in Games Lobby</span>
            <input type="checkbox" checked={draft.lobbyVisible} onChange={(e) => setDraft({ ...draft, lobbyVisible: e.target.checked })} />
          </div>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Game Title"
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/[0.1] text-white"
          />
          <textarea
            rows={2}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            placeholder="Description"
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/[0.1] text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Starting Hand (3–10)</span>
            <input type="number" min={3} max={10} value={draft.rules.startingHandSize} onChange={(e) => updateRule("startingHandSize", Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Turn Timeout (s)</span>
            <input type="number" min={10} max={120} value={draft.rules.turnTimeoutSec} onChange={(e) => updateRule("turnTimeoutSec", Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Match Expiry (min)</span>
            <input type="number" min={5} max={180} value={draft.rules.matchExpiryMin} onChange={(e) => updateRule("matchExpiryMin", Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Empty Draw Pile</span>
            <select value={draft.rules.emptyDrawPileRule} onChange={(e) => updateRule("emptyDrawPileRule", e.target.value)} className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-white">
              <option value="reshuffle_keep_top">Reshuffle (Keep Top)</option>
              <option value="end_compare_hand">End & Compare Hands</option>
            </select>
          </label>
          <label className="col-span-2 flex items-center gap-2 text-zinc-300">
            <input type="checkbox" checked={draft.rules.playDrawnCardImmediately} onChange={(e) => updateRule("playDrawnCardImmediately", e.target.checked)} />
            Allow playing drawn playable card immediately
          </label>
          <label className="col-span-2 flex items-center gap-2 text-zinc-300">
            <input type="checkbox" checked={draft.rules.allowRematch} onChange={(e) => updateRule("allowRematch", e.target.checked)} />
            Allow rematch after finished match
          </label>
        </div>
      </div>

      {/* Versions & Recent Matches side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-white/[0.06] text-xs">
        <div className="space-y-2">
          <h4 className="font-semibold text-zinc-300">Version History</h4>
          {versions.slice(0, 5).map((v) => (
            <div key={v._id} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">
              <div>
                <span className="font-mono font-bold text-white">v{v.version}</span>
                <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded ${v.status === "published" ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-700 text-zinc-300"}`}>{v.status}</span>
                <p className="text-[11px] text-zinc-400">{v.changelog}</p>
              </div>
              {v.status !== "published" && (
                <button onClick={() => handleRollback(v.version)} className="flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-amber-500/20 text-zinc-200">
                  <RotateCcw className="w-3 h-3" /> Rollback
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <h4 className="font-semibold text-zinc-300">Recent Card Matches (Public Log Only)</h4>
          {matches.slice(0, 5).map((m) => (
            <div key={m._id} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/[0.05]">
              <div className="font-mono text-[11px] text-zinc-300">
                {String(m._id).slice(-8)} · {m.status} · v{m.configVersion}
              </div>
              {m.status !== "invalidated" && (
                <button onClick={() => handleInvalidate(m._id)} className="flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 text-rose-300">
                  <Ban className="w-3 h-3" /> Invalidate
                </button>
              )}
            </div>
          ))}
          {matches.length === 0 && <p className="text-zinc-500">No matches yet.</p>}
        </div>
      </div>
    </div>
  );
}
