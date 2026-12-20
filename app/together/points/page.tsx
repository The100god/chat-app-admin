"use client";

import React, { useEffect, useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { adminApi } from "@/lib/api";
import { Trophy, Coins, Users, User, Send } from "lucide-react";

export default function PointManagementPage() {
  const [selectedGame, setSelectedGame] = useState("all");
  const [games, setGames] = useState<any[]>([]);
  const [pairs, setPairs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Manual Point Distribution form (dropdowns only — NO manual ID typing!)
  const [targetType, setTargetType] = useState<"pair" | "user">("pair");
  const [selectedPairId, setSelectedPairId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [distGameKey, setDistGameKey] = useState("all");
  const [points, setPoints] = useState<number>(20);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const flash = (text: string, type: "ok" | "err" = "ok") => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [overview, led] = await Promise.all([
        adminApi.getPointsOverview(selectedGame),
        adminApi.getUnifiedPointsLedger({ gameKey: selectedGame, page }),
      ]);
      setGames(overview.games || []);
      setPairs(overview.pairs || []);
      setUsers(overview.users || []);
      setLedger(led.entries || []);
      setTotalPages(led.pagination?.totalPages || 1);

      if (!selectedPairId && overview.pairs?.length > 0) {
        setSelectedPairId(overview.pairs[0].pairId);
      }
      if (!selectedUserId && overview.users?.length > 0) {
        setSelectedUserId(overview.users[0].id);
      }
    } catch (e: any) {
      flash(e.message || "Failed to load point management data", "err");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [selectedGame, page]);

  const handleDistribute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminApi.adjustUnifiedPoints({
        targetType,
        pairId: targetType === "pair" ? selectedPairId : undefined,
        userId: targetType === "user" ? selectedUserId : undefined,
        gameKey: distGameKey,
        points: Number(points),
        reason,
      });
      setReason("");
      flash(`Points (${points >= 0 ? "+" : ""}${points}) distributed and recorded in ledger.`);
      await loadAll();
    } catch (e: any) {
      flash(e.message || "Failed to distribute points", "err");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      title="Point Management"
      subtitle="Unified point overview, manual distribution, and immutable ledger across all games combined & individually"
      onRefresh={loadAll}
    >
      {msg && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            msg.type === "ok"
              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
              : "bg-rose-500/15 text-rose-300 border-rose-500/30"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Game Scope Filter (All Combined vs Individual Game) */}
      <div className="glass-panel rounded-2xl p-4 border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span className="font-semibold">View Scope:</span>
          <select
            value={selectedGame}
            onChange={(e) => {
              setSelectedGame(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/[0.12] text-white text-xs outline-none"
          >
            <option value="all">All Games (Combined)</option>
            {games.map((g) => (
              <option key={g.key} value={g.key}>
                {g.icon} {g.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-4 text-xs text-zinc-400 font-mono">
          <span>{pairs.length} pairs</span>
          <span>{users.length} users</span>
          <span>{games.length} games</span>
        </div>
      </div>

      {/* Manual Point Distribution Form */}
      <form
        onSubmit={handleDistribute}
        className="glass-panel rounded-2xl p-5 border border-amber-500/25 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            Manual Point Distribution
          </h3>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setTargetType("pair")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                targetType === "pair"
                  ? "bg-amber-500/25 text-amber-300 border border-amber-500/40"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Pair (UserA:UserB)
            </button>
            <button
              type="button"
              onClick={() => setTargetType("user")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                targetType === "user"
                  ? "bg-indigo-500/25 text-indigo-300 border border-indigo-500/40"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <User className="w-3.5 h-3.5" /> Individual User
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {targetType === "pair" ? (
            <label className="space-y-1">
              <span className="text-zinc-400">Select Pair (UserA:UserB)</span>
              <select
                required
                value={selectedPairId}
                onChange={(e) => setSelectedPairId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/[0.12] text-white outline-none"
              >
                {pairs.length === 0 && <option value="">No pairs available</option>}
                {pairs.map((p) => (
                  <option key={p.pairId} value={p.pairId}>
                    {p.displayLabel}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="space-y-1">
              <span className="text-zinc-400">Select Individual User</span>
              <select
                required
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/[0.12] text-white outline-none"
              >
                {users.length === 0 && <option value="">No users available</option>}
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="space-y-1">
            <span className="text-zinc-400">Game</span>
            <select
              value={distGameKey}
              onChange={(e) => setDistGameKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/[0.12] text-white outline-none"
            >
              <option value="all">All Games (General Bonus)</option>
              {games.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.icon} {g.title}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-zinc-400">Points (+/-)</span>
            <input
              type="number"
              required
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/[0.12] text-white font-mono outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-zinc-400">Reason (Required)</span>
            <input
              type="text"
              required
              minLength={3}
              placeholder="e.g. Event winner bonus"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/[0.12] text-white outline-none"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting || (targetType === "pair" ? !selectedPairId : !selectedUserId)}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {submitting ? "Applying..." : "Apply Point Adjustment"}
        </button>
      </form>

      {/* Pair Summary Table */}
      <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
          Pair Points Summary ({selectedGame === "all" ? "All Games Combined" : selectedGame})
        </h3>
        {loading ? (
          <p className="text-xs text-zinc-500">Loading...</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="text-zinc-400 border-b border-white/[0.08]">
              <tr>
                <th className="py-2">Pair (UserA:UserB)</th>
                <th>Together Pts</th>
                <th>Card Pts</th>
                <th>Total</th>
                <th>Wins</th>
                <th>Matches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-200">
              {pairs.map((p) => (
                <tr key={p.pairId} className="hover:bg-white/[0.02]">
                  <td className="py-2 font-medium">{p.displayLabel}</td>
                  <td className="font-mono text-indigo-300">{p.togetherPoints}</td>
                  <td className="font-mono text-emerald-300">{p.cardPoints}</td>
                  <td className="font-mono font-bold text-amber-300">{p.filteredPoints}</td>
                  <td>{p.totalWins}</td>
                  <td>{p.matchesPlayed}</td>
                </tr>
              ))}
              {pairs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-zinc-500">
                    No pairs found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Individual Users Summary Table */}
      <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
          Individual User Points
        </h3>
        <table className="w-full text-left text-xs">
          <thead className="text-zinc-400 border-b border-white/[0.08]">
            <tr>
              <th className="py-2">User</th>
              <th>Together Pts</th>
              <th>Card Pts</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-zinc-200">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02]">
                <td className="py-2 font-medium">{u.label}</td>
                <td className="font-mono text-indigo-300">{u.togetherPoints}</td>
                <td className="font-mono text-emerald-300">{u.cardPoints}</td>
                <td className="font-mono font-bold text-amber-300">{u.totalPoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Unified Immutable Ledger */}
      <div className="glass-panel rounded-2xl p-5 border border-white/[0.08] overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
          Unified Points Ledger (Read-Only / Append-Only)
        </h3>
        <table className="w-full text-left text-xs">
          <thead className="text-zinc-400 border-b border-white/[0.08]">
            <tr>
              <th className="py-2">Source</th>
              <th>Game</th>
              <th>User</th>
              <th>Pair</th>
              <th>Type</th>
              <th>Points</th>
              <th>Reason</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-zinc-200">
            {ledger.map((e) => (
              <tr key={`${e.source}-${e.id}`}>
                <td className="py-2 font-mono text-[10px] uppercase text-zinc-400">{e.source}</td>
                <td className="font-mono text-zinc-300">{e.gameKey}</td>
                <td>{e.userLabel}</td>
                <td className="text-zinc-400">{e.pairLabel}</td>
                <td className="font-mono">{e.rewardType}</td>
                <td className={`font-mono font-bold ${e.points >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {e.points >= 0 ? `+${e.points}` : e.points}
                </td>
                <td className="text-zinc-400 max-w-[180px] truncate">{e.reason || "—"}</td>
                <td className="text-zinc-500">{new Date(e.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {ledger.length === 0 && (
              <tr>
                <td colSpan={8} className="py-4 text-center text-zinc-500">
                  No ledger entries yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex justify-end gap-2 mt-3 text-xs">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 rounded bg-white/[0.05] disabled:opacity-30">
            Prev
          </button>
          <span className="py-1 text-zinc-400">
            Page {page} / {totalPages}
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded bg-white/[0.05] disabled:opacity-30">
            Next
          </button>
        </div>
      </div>
    </AdminLayout>
  );
}
