import React, { useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Download,
  FileText,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Target,
  Trash2,
} from "lucide-react";
import {
  DIFFICULTY_META,
  LANGUAGE_META,
  type BossCard,
  type SavedBattleRecord,
} from "../../shared/types.ts";
import { downloadFlashcardsCsv } from "../lib/flashcards.ts";
import { downloadRevisionSheet } from "../lib/revisionSheet.ts";
import { getBadges, getLevelInfo, type LearnerProgress } from "../lib/progress.ts";
import { ProgressReportModal } from "./ProgressReportModal.tsx";

interface HistoryViewProps {
  bosses: BossCard[];
  prebuiltBosses: BossCard[];
  history: SavedBattleRecord[];
  progress: LearnerProgress;
  learnerName?: string;
  combinedWeakSpotBoss: BossCard | null;
  onStudyBoss: (boss: BossCard) => void;
  onChallengeBoss: (boss: BossCard) => void;
  onStartGauntlet: (bosses: BossCard[]) => void;
  onRematchWeakSpots: (record: SavedBattleRecord) => void;
  onViewDebrief: (record: SavedBattleRecord) => void;
  onDeleteBoss: (bossId: string) => void;
  onDeleteRecord: (battleId: string) => void;
  onGoSummon: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  bosses,
  prebuiltBosses,
  history,
  progress,
  learnerName,
  combinedWeakSpotBoss,
  onStudyBoss,
  onChallengeBoss,
  onStartGauntlet,
  onRematchWeakSpots,
  onViewDebrief,
  onDeleteBoss,
  onDeleteRecord,
  onGoSummon,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reportOpen, setReportOpen] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const badges = getBadges(progress);

  const gauntletCandidates = useMemo(() => {
    const seen = new Set<string>();
    const combined: BossCard[] = [];
    for (const b of [...bosses, ...prebuiltBosses]) {
      if (!seen.has(b.boss_id)) {
        seen.add(b.boss_id);
        combined.push(b);
      }
    }
    return combined;
  }, [bosses, prebuiltBosses]);

  const toggleCandidate = (bossId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(bossId)) {
        return prev.filter((id) => id !== bossId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, bossId];
    });
  };

  const handleLaunchGauntlet = () => {
    const chosen = selectedIds
      .map((id) => gauntletCandidates.find((b) => b.boss_id === id))
      .filter((b): b is BossCard => Boolean(b));
    if (chosen.length >= 2) {
      onStartGauntlet(chosen);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">
            Saved Bosses & History
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Rematch any Boss, drill weak spots, run a multi-chapter Boss Gauntlet, or export
            flashcards and revision sheets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-elevated"
          >
            <FileText className="h-4 w-4 text-accent" />
            Progress Report
          </button>
          <button
            type="button"
            onClick={onGoSummon}
            className="whitespace-nowrap rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
          >
            Create New Boss
          </button>
        </div>
      </div>

      {/* Rewards, Daily Streak & Badges */}
      <section className="mb-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs text-ink-muted">Level &amp; XP</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 font-display text-2xl font-semibold text-ink">
                <Sparkles className="h-5 w-5 text-accent" />
                Level {levelInfo.level}
              </p>
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                {levelInfo.xpInLevel} / {levelInfo.xpPerLevel} XP to next level
              </p>
            </div>

            <div className="border-l border-line pl-6">
              <p className="text-xs text-ink-muted">Daily Streak</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 font-display text-2xl font-semibold text-ink">
                <Flame className="h-5 w-5 text-accent" />
                {progress.streakDays} day{progress.streakDays === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-ink-muted">
                {progress.lessonsRead} lessons · {progress.quizzesCompleted} warm-ups
              </p>
            </div>
          </div>

          <div className="w-full max-w-[260px]">
            <div className="mb-1 flex justify-between text-[11px] text-ink-muted">
              <span>XP Progress</span>
              <span className="font-mono tabular-nums">{progress.xp} XP total</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${levelInfo.percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {badges.map((badge) => (
            <div
              key={badge.id}
              title={badge.description}
              className={`rounded-lg border p-2.5 text-center transition-colors ${
                badge.earned
                  ? "border-accent/45 bg-accent/10 text-ink"
                  : "border-line bg-canvas/50 text-ink-muted opacity-55"
              }`}
            >
              <Award
                className={`mx-auto h-4 w-4 ${badge.earned ? "text-accent" : "text-ink-muted/60"}`}
              />
              <p className="mt-1 text-[11px] font-semibold leading-tight">{badge.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Weak-Spot Review Mode across all battles */}
      {combinedWeakSpotBoss && (
        <section className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-danger/35 bg-danger/5 p-5">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-danger">
              <Target className="h-3.5 w-3.5" />
              Weak-Spot Review Mode
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-ink">
              Review {combinedWeakSpotBoss.rubric_concepts.length} tricky topic
              {combinedWeakSpotBoss.rubric_concepts.length === 1 ? "" : "s"} in one place
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {combinedWeakSpotBoss.rubric_concepts.map((c) => c.title).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onStudyBoss(combinedWeakSpotBoss)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-accent/50 bg-accent/15 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-accent/25"
            >
              <BookOpen className="h-3.5 w-3.5 text-accent" />
              Study Weak Spots
            </button>
            <button
              type="button"
              onClick={() => onChallengeBoss(combinedWeakSpotBoss)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white hover:bg-danger-hover"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Practice Retry
            </button>
          </div>
        </section>
      )}

      {/* Multi-chapter Boss Gauntlet builder */}
      <section className="mb-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-xs font-medium text-accent">Multi-Chapter Mode</p>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-ink">Boss Gauntlet</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Select 2 or 3 Bosses to battle back-to-back with a combined mastery summary at the end.
            </p>
          </div>
          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={handleLaunchGauntlet}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Swords className="h-4 w-4" />
            Start Gauntlet ({selectedIds.length}/3)
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {gauntletCandidates.slice(0, 9).map((boss) => {
            const orderIdx = selectedIds.indexOf(boss.boss_id);
            const checked = orderIdx !== -1;
            const disabled = !checked && selectedIds.length >= 3;
            return (
              <label
                key={boss.boss_id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                  checked
                    ? "border-accent/60 bg-accent/10"
                    : disabled
                    ? "cursor-not-allowed border-line bg-canvas/50 opacity-50"
                    : "border-line bg-canvas hover:border-line-strong"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggleCandidate(boss.boss_id)}
                  className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-medium text-ink">{boss.boss_name}</p>
                    {checked && (
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-accent">
                        #{orderIdx + 1}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {boss.source_title} · {boss.max_hp} HP
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="lg:col-span-5">
          <h2 className="mb-3 font-display text-xl font-semibold text-ink">Summoned Bosses</h2>
          {bosses.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
              No bosses saved yet. Create one from your study notes to start building your deck.
            </div>
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line bg-surface">
              {bosses.map((boss) => (
                <div key={boss.boss_id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{boss.boss_name}</p>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {boss.source_title} · {LANGUAGE_META[boss.language].label} · {boss.max_hp} HP
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadFlashcardsCsv(boss)}
                      title="Export Anki / CSV flashcards"
                      aria-label={`Export flashcards for ${boss.boss_name}`}
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-line-strong px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                    >
                      <Download className="h-3 w-3 text-accent" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => onChallengeBoss(boss)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-elevated px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-accent hover:text-accent-ink"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Rematch
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBoss(boss.boss_id)}
                      title="Delete saved Boss"
                      aria-label={`Delete ${boss.boss_name}`}
                      className="inline-flex items-center justify-center rounded-lg border border-line-strong p-1.5 text-ink-muted transition-colors hover:border-danger/50 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7">
          <h2 className="mb-3 font-display text-xl font-semibold text-ink">
            Recent Battle Scorecards
          </h2>
          {history.length === 0 ? (
            <div className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
              Complete a battle to record your mastery score and weak-concept breakdown here.
            </div>
          ) : (
            <div className="divide-y divide-line rounded-xl border border-line bg-surface">
              {history.map((record) => {
                const modeLabel =
                  record.battle.difficulty && record.battle.difficulty in DIFFICULTY_META
                    ? DIFFICULTY_META[record.battle.difficulty].shortLabel
                    : "Standard";
                return (
                  <div
                    key={record.battle.battle_id}
                    className="flex flex-wrap items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{record.boss.boss_name}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {record.battle.status === "victory"
                          ? "Victory"
                          : record.battle.status === "defeat"
                          ? "Defeat"
                          : "Ended early"}{" "}
                        · {modeLabel} · {new Date(record.battle.started_at).toLocaleDateString()} ·{" "}
                        {record.weak_concepts.length} weak concept
                        {record.weak_concepts.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-1 font-mono text-sm font-semibold text-accent tabular-nums">
                        {record.mastery_percent}%
                      </span>
                      {record.weak_concepts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onRematchWeakSpots(record)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-danger px-2.5 py-1.5 text-xs font-medium text-white hover:bg-danger-hover"
                        >
                          <Target className="h-3 w-3" />
                          Weak Spots
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewDebrief(record)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-elevated"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Debrief
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadRevisionSheet(record)}
                        title="Download revision sheet (.md)"
                        aria-label="Download revision sheet"
                        className="inline-flex items-center justify-center rounded-lg border border-line-strong p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.battle.battle_id)}
                        title="Delete battle record"
                        aria-label={`Delete battle record for ${record.boss.boss_name}`}
                        className="inline-flex items-center justify-center rounded-lg border border-line-strong p-1.5 text-ink-muted transition-colors hover:border-danger/50 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ProgressReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        learnerName={learnerName}
        progress={progress}
        history={history}
      />
    </div>
  );
};

