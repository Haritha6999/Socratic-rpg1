import React from "react";
import { Play, Plus } from "lucide-react";
import {
  LANGUAGE_META,
  type BossCard,
  type BossVoiceId,
  type CoachingStyle,
  type DifficultyMode,
} from "../../shared/types.ts";
import { BattleSettingsBar } from "./BattleSettingsBar.tsx";
import { BossPortrait } from "./BossPortrait.tsx";

interface ArenaLobbyProps {
  activeBoss: BossCard | null;
  prebuiltBosses: BossCard[];
  difficulty: DifficultyMode;
  onDifficultyChange: (mode: DifficultyMode) => void;
  bilingualTerms: boolean;
  onBilingualChange: (enabled: boolean) => void;
  coachingStyle: CoachingStyle;
  onCoachingStyleChange: (style: CoachingStyle) => void;
  voiceId: BossVoiceId;
  onVoiceIdChange: (voiceId: BossVoiceId) => void;
  error: string | null;
  starting: boolean;
  onStartBattle: (boss: BossCard) => void;
  onGoSummon: () => void;
}

export const ArenaLobby: React.FC<ArenaLobbyProps> = ({
  activeBoss,
  prebuiltBosses,
  difficulty,
  onDifficultyChange,
  bilingualTerms,
  onBilingualChange,
  coachingStyle,
  onCoachingStyleChange,
  voiceId,
  onVoiceIdChange,
  error,
  starting,
  onStartBattle,
  onGoSummon,
}) => {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-sm text-ink-muted">Ready to duel</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
            Choose a Boss to Enter the Arena
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Challenge your summoned Boss or start immediately with one of the built-in study
            guardians.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoSummon}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-elevated"
        >
          <Plus className="h-4 w-4" />
          Upload Custom Notes
        </button>
      </div>

      <div className="mb-8">
        <BattleSettingsBar
          difficulty={difficulty}
          onDifficultyChange={onDifficultyChange}
          bilingualTerms={bilingualTerms}
          onBilingualChange={onBilingualChange}
          coachingStyle={coachingStyle}
          onCoachingStyleChange={onCoachingStyleChange}
          voiceId={voiceId}
          onVoiceIdChange={onVoiceIdChange}
        />
      </div>

      {error && (
        <p className="mb-6 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger-ink">
          {error}
        </p>
      )}

      {activeBoss && (
        <section className="mb-10 rounded-xl border border-accent/40 bg-surface p-5 sm:p-6">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <BossPortrait
                artKey={activeBoss.art_key}
                userGender={activeBoss.user_gender}
                bossName={activeBoss.boss_name}
                bossTitle={activeBoss.boss_title}
                hp={activeBoss.max_hp}
                maxHp={activeBoss.max_hp}
                compact
              />
            </div>
            <div className="space-y-4 lg:col-span-7">
              <div>
                <p className="text-xs font-medium text-accent">
                  Your active Boss · {LANGUAGE_META[activeBoss.language].label} ·{" "}
                  {activeBoss.rubric_concepts.length} concepts
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                  {activeBoss.boss_name}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">{activeBoss.source_title}</p>
              </div>
              <p className="rounded-lg border border-line bg-canvas p-4 font-display text-base leading-relaxed text-ink">
                &ldquo;{activeBoss.opening_riddle}&rdquo;
              </p>
              <button
                type="button"
                disabled={starting}
                onClick={() => onStartBattle(activeBoss)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-danger px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-danger-hover disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                {starting ? "Starting..." : "Start Battle"}
              </button>
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">
          Quick-Start Arena Guardians
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {prebuiltBosses.map((boss) => (
            <article
              key={boss.boss_id}
              className="flex flex-col rounded-xl border border-line bg-surface p-4"
            >
              <BossPortrait
                artKey={boss.art_key}
                userGender={boss.user_gender}
                bossName={boss.boss_name}
                bossTitle={boss.boss_title}
                hp={boss.max_hp}
                maxHp={boss.max_hp}
                compact
              />
              <p className="mt-3 text-xs text-ink-muted">
                {boss.source_title} · {boss.rubric_concepts.length} concepts
              </p>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-ink">
                &ldquo;{boss.opening_riddle}&rdquo;
              </p>
              <button
                type="button"
                disabled={starting}
                onClick={() => onStartBattle(boss)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                {starting ? "Starting..." : "Enter Arena"}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
