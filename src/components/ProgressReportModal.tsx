import React from "react";
import { Award, Flame, Printer, Sparkles, X } from "lucide-react";
import type { SavedBattleRecord } from "../../shared/types.ts";
import { getBadges, getLevelInfo, type LearnerProgress } from "../lib/progress.ts";

interface ProgressReportModalProps {
  open: boolean;
  onClose: () => void;
  learnerName?: string;
  progress: LearnerProgress;
  history: SavedBattleRecord[];
}

export const ProgressReportModal: React.FC<ProgressReportModalProps> = ({
  open,
  onClose,
  learnerName,
  progress,
  history,
}) => {
  if (!open) return null;

  const levelInfo = getLevelInfo(progress.xp);
  const badges = getBadges(progress);
  const earnedBadges = badges.filter((b) => b.earned);

  const avgMastery =
    history.length > 0
      ? Math.round(history.reduce((sum, r) => sum + r.mastery_percent, 0) / history.length)
      : 0;

  // Gather strong areas (fully cleared concepts) and areas to practice (unmastered)
  const strongSet = new Set<string>();
  const weakSet = new Set<string>();
  const topicsSet = new Set<string>();

  for (const record of history) {
    topicsSet.add(record.boss.source_title);
    for (const c of record.boss.rubric_concepts) {
      const dealt = record.battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0;
      if (dealt >= c.max_damage) {
        strongSet.add(c.title);
      } else {
        weakSet.add(c.title);
      }
    }
  }
  // If mastered in a later battle, remove from needs practice
  for (const mastered of strongSet) {
    weakSet.delete(mastered);
  }

  const strongAreas = Array.from(strongSet).slice(0, 10);
  const needsPractice = Array.from(weakSet).slice(0, 10);
  const topicsStudied = Array.from(topicsSet).slice(0, 10);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Progress Summary Report"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-[760px] overflow-y-auto rounded-2xl border border-line-strong bg-surface p-6 shadow-2xl sm:p-8 print:max-h-none print:overflow-visible print:border-0 print:bg-white print:text-black print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">
              Parent &amp; Teacher Summary
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              {learnerName ? `${learnerName}'s Learning Progress` : "Learning Progress Report"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Generated on {new Date().toLocaleDateString()} · Socratic RPG
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="rounded-lg border border-line-strong p-2 text-ink-muted hover:bg-elevated hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Snapshot stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-canvas p-3.5">
            <p className="text-[11px] font-medium text-ink-muted">Level</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-display text-xl font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-accent" />
              Lv. {levelInfo.level}
            </p>
            <p className="text-[11px] text-ink-muted">{progress.xp} XP total</p>
          </div>
          <div className="rounded-xl border border-line bg-canvas p-3.5">
            <p className="text-[11px] font-medium text-ink-muted">Daily Streak</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-display text-xl font-semibold text-ink">
              <Flame className="h-4 w-4 text-accent" />
              {progress.streakDays} day{progress.streakDays === 1 ? "" : "s"}
            </p>
            <p className="text-[11px] text-ink-muted">{progress.lessonsRead} lessons read</p>
          </div>
          <div className="rounded-xl border border-line bg-canvas p-3.5">
            <p className="text-[11px] font-medium text-ink-muted">Battles Finished</p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">
              {history.length}
            </p>
            <p className="text-[11px] text-ink-muted">{progress.battlesWon} won</p>
          </div>
          <div className="rounded-xl border border-line bg-canvas p-3.5">
            <p className="text-[11px] font-medium text-ink-muted">Average Mastery</p>
            <p className="mt-1 font-display text-xl font-semibold text-accent">{avgMastery}%</p>
            <p className="text-[11px] text-ink-muted">{progress.quizzesCompleted} warm-ups</p>
          </div>
        </div>

        {/* Strong vs needs practice */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-success/35 bg-success/5 p-4">
            <h3 className="text-sm font-semibold text-success">Strong Areas</h3>
            {strongAreas.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">
                Complete a battle to start tracking mastered topics here.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm text-ink">
                {strongAreas.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-danger/35 bg-danger/5 p-4">
            <h3 className="text-sm font-semibold text-danger">Needs Extra Practice</h3>
            {needsPractice.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">
                No pending weak spots right now. Great work!
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm text-ink">
                {needsPractice.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Topics studied */}
        {topicsStudied.length > 0 && (
          <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
            <h3 className="text-sm font-semibold text-ink">Chapters Practiced</h3>
            <p className="mt-1.5 text-sm text-ink-muted">{topicsStudied.join(" · ")}</p>
          </div>
        )}

        {/* Badges */}
        <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Award className="h-4 w-4 text-accent" />
            Badges Earned ({earnedBadges.length}/{badges.length})
          </h3>
          {earnedBadges.length === 0 ? (
            <p className="mt-2 text-xs text-ink-muted">
              Finish a lesson, quiz, or battle to earn the first badge!
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {earnedBadges.map((badge) => (
                <span
                  key={badge.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/15 px-2.5 py-1 text-xs font-medium text-ink"
                >
                  <Award className="h-3 w-3 text-accent" />
                  {badge.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
