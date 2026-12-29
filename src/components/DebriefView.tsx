import React from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  PenTool,
  Plus,
  Printer,
  RotateCcw,
  Swords,
  Target,
} from "lucide-react";
import {
  DIFFICULTY_META,
  LANGUAGE_META,
  type GauntletSession,
  type SavedBattleRecord,
} from "../../shared/types.ts";
import { downloadFlashcardsCsv } from "../lib/flashcards.ts";
import { downloadRevisionSheet } from "../lib/revisionSheet.ts";
import { BossPortrait } from "./BossPortrait.tsx";

interface DebriefViewProps {
  record: SavedBattleRecord;
  gauntlet?: GauntletSession | null;
  onNextGauntletBoss?: () => void;
  onStudyBoss: (boss: SavedBattleRecord["boss"]) => void;
  onRematch: () => void;
  onRematchWeakSpots: (record: SavedBattleRecord) => void;
  onNewBoss: () => void;
}

export const DebriefView: React.FC<DebriefViewProps> = ({
  record,
  gauntlet,
  onNextGauntletBoss,
  onStudyBoss,
  onRematch,
  onRematchWeakSpots,
  onNewBoss,
}) => {
  const { battle, boss, mastery_percent, weak_concepts } = record;
  const isVictory = battle.status === "victory";
  const isDefeat = battle.status === "defeat";
  const modeLabel =
    battle.difficulty && battle.difficulty in DIFFICULTY_META
      ? DIFFICULTY_META[battle.difficulty].label
      : "Standard";

  const hasMoreGauntletBosses = Boolean(
    gauntlet && gauntlet.currentIndex < gauntlet.bosses.length - 1
  );
  const gauntletComplete = Boolean(
    gauntlet && gauntlet.results.length >= gauntlet.bosses.length && gauntlet.bosses.length > 1
  );
  const gauntletAverage = gauntletComplete && gauntlet
    ? Math.round(
        gauntlet.results.reduce((sum, r) => sum + r.mastery_percent, 0) /
          Math.max(1, gauntlet.results.length)
      )
    : 0;
  const gauntletWeakTotal = gauntletComplete && gauntlet
    ? gauntlet.results.reduce((sum, r) => sum + r.weak_concepts.length, 0)
    : 0;

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <BossPortrait
            artKey={boss.art_key}
            userGender={boss.user_gender}
            bossName={boss.boss_name}
            bossTitle={boss.boss_title}
            hp={battle.boss_hp}
            maxHp={battle.boss_max_hp}
            compact
          />

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs text-ink-muted">
              {gauntlet
                ? `Gauntlet Ch. ${gauntlet.currentIndex + 1} of ${gauntlet.bosses.length} · `
                : "Battle outcome · "}
              {modeLabel} · {LANGUAGE_META[boss.language].label}
              {battle.bilingual_terms && boss.language !== "en" ? " (Bilingual)" : ""}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-ink">
              {isVictory
                ? "Victory achieved"
                : isDefeat
                ? "Shield broken"
                : battle.turns_count === 0 && mastery_percent === 0
                ? "Ended before answering"
                : "Ended early"}
            </h1>
            {battle.status === "aborted" && battle.turns_count === 0 && mastery_percent === 0 && (
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                You didn&apos;t submit any answers yet, so no Boss damage was dealt and your
                starting shield stayed untouched.
              </p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
              <div>
                <p className="text-xs text-ink-muted">Mastery</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-accent tabular-nums">
                  {mastery_percent}%
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Answers</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-ink tabular-nums">
                  {battle.turns_count}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Shield left</p>
                <p className="mt-1 font-mono text-xl font-semibold text-ink tabular-nums">
                  {battle.student_hp}/{battle.student_max_hp}
                </p>
                <p className="mt-0.5 text-[10px] leading-tight text-ink-muted">
                  Starts full; drops on wrong answers
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 print:hidden">
              {hasMoreGauntletBosses && gauntlet && onNextGauntletBoss && (
                <button
                  type="button"
                  onClick={onNextGauntletBoss}
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  <Swords className="h-4 w-4" />
                  Next Gauntlet Boss ({gauntlet.currentIndex + 2} of {gauntlet.bosses.length})
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {weak_concepts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRematchWeakSpots(record)}
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-danger-hover"
                >
                  <Target className="h-4 w-4" />
                  Rematch Weak Spots ({weak_concepts.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => onStudyBoss(boss)}
                className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-accent/50 bg-accent/10 px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-accent/20"
              >
                <BookOpen className="h-4 w-4 text-accent" />
                Open Study Guide (Learn Concepts)
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onRematch}
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <RotateCcw className="h-4 w-4" />
                  Rematch
                </button>
                <button
                  type="button"
                  onClick={onNewBoss}
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <Plus className="h-4 w-4" />
                  New Boss
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => downloadRevisionSheet(record)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <Download className="h-3.5 w-3.5 text-accent" />
                  Sheet (.md)
                </button>
                <button
                  type="button"
                  onClick={() => downloadFlashcardsCsv(boss)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <Download className="h-3.5 w-3.5 text-accent" />
                  Flashcards (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          {gauntletComplete && gauntlet && (
            <div className="rounded-xl border border-accent/45 bg-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p className="text-xs font-medium text-accent">Multi-Chapter Run Complete</p>
                  <h2 className="mt-0.5 font-display text-xl font-semibold text-ink">
                    Boss Gauntlet Summary
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-ink-muted">Average mastery</p>
                  <p className="font-mono text-2xl font-semibold text-accent tabular-nums">
                    {gauntletAverage}%
                  </p>
                </div>
              </div>

              <div className="mt-4 divide-y divide-line">
                {gauntlet.results.map((res, idx) => (
                  <div key={res.battle.battle_id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        Ch. {idx + 1}: {res.boss.boss_name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {res.boss.source_title} ·{" "}
                        {res.battle.status === "victory"
                          ? "Victory"
                          : res.battle.status === "defeat"
                          ? "Defeat"
                          : "Ended early"}{" "}
                        · {res.weak_concepts.length} weak concept
                        {res.weak_concepts.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-accent tabular-nums">
                      {res.mastery_percent}%
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 border-t border-line pt-3 text-xs text-ink-muted">
                {gauntletWeakTotal === 0
                  ? "Flawless gauntlet! Every chapter concept was defended."
                  : `${gauntletWeakTotal} total weak concept${gauntletWeakTotal === 1 ? "" : "s"} across ${gauntlet.results.length} chapters.`}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-ink">
              Concept Rubric Breakdown
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {weak_concepts.length === 0
                ? "You defended every concept on this rubric with verified reasoning."
                : `${weak_concepts.length} concept${weak_concepts.length > 1 ? "s" : ""} still need stronger causal explanation.`}
            </p>

            <div className="mt-5 divide-y divide-line rounded-lg border border-line bg-canvas">
              {boss.rubric_concepts.map((concept) => {
                const mastery = battle.concepts_mastered[concept.concept_id];
                const dealt = mastery?.damage_dealt ?? 0;
                const cleared = dealt >= concept.max_damage;
                return (
                  <div key={concept.concept_id} className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-2.5">
                        {cleared ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-ink">{concept.title}</p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            {cleared ? "Mastered" : "Needs review"}
                            {mastery?.verified_by_sketch ? " · Sketch verified" : ""}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-ink tabular-nums">
                        {dealt} / {concept.max_damage} HP
                      </span>
                    </div>
                    {mastery?.feedback && (
                      <p className="mt-2 pl-6 text-xs leading-relaxed text-ink-muted">
                        {mastery.feedback}
                      </p>
                    )}
                    {!cleared && (
                      <div className="mt-2 flex items-center gap-1.5 pl-6 text-xs text-accent">
                        <PenTool className="h-3 w-3 shrink-0" />
                        <span>Practice sketch: {concept.expected_diagram_hint}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

