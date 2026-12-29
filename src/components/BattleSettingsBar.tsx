import React from "react";
import { BookOpen, Mic } from "lucide-react";
import {
  BOSS_VOICE_META,
  COACHING_STYLE_META,
  DIFFICULTY_META,
  READING_LEVEL_META,
  type BossVoiceId,
  type CoachingStyle,
  type DifficultyMode,
  type ReadingLevel,
} from "../../shared/types.ts";

interface BattleSettingsBarProps {
  difficulty: DifficultyMode;
  onDifficultyChange: (mode: DifficultyMode) => void;
  bilingualTerms: boolean;
  onBilingualChange: (enabled: boolean) => void;
  coachingStyle: CoachingStyle;
  onCoachingStyleChange: (style: CoachingStyle) => void;
  readingLevel?: ReadingLevel;
  onReadingLevelChange?: (level: ReadingLevel) => void;
  voiceId: BossVoiceId;
  onVoiceIdChange: (voiceId: BossVoiceId) => void;
  compact?: boolean;
}

const MODES: DifficultyMode[] = ["practice", "standard", "viva"];
const STYLES: CoachingStyle[] = ["mentor", "rival", "examiner"];
const READING_LEVELS: ReadingLevel[] = ["kids", "school", "exam"];
const VOICES: BossVoiceId[] = [
  "auto",
  "Charon",
  "Fenrir",
  "Puck",
  "Kore",
  "Aoede",
  "Zephyr",
];

export const BattleSettingsBar: React.FC<BattleSettingsBarProps> = ({
  difficulty,
  onDifficultyChange,
  bilingualTerms,
  onBilingualChange,
  coachingStyle,
  onCoachingStyleChange,
  readingLevel = "kids",
  onReadingLevelChange,
  voiceId,
  onVoiceIdChange,
  compact = false,
}) => {
  const cfg = DIFFICULTY_META[difficulty];

  return (
    <div
      className={`space-y-3 rounded-xl border border-line bg-surface ${
        compact ? "px-4 py-3" : "px-5 py-3.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-ink-muted">Exam mode</span>
          <div
            role="group"
            aria-label="Exam difficulty mode"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas p-1"
          >
            {MODES.map((mode) => {
              const active = difficulty === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDifficultyChange(mode)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? mode === "viva"
                        ? "bg-danger text-white shadow-sm"
                        : "bg-elevated text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {DIFFICULTY_META[mode].label}
                </button>
              );
            })}
          </div>
          {!compact && <span className="text-xs text-ink-muted">{cfg.description}</span>}
        </div>

        <button
          type="button"
          aria-pressed={bilingualTerms}
          onClick={() => onBilingualChange(!bilingualTerms)}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            bilingualTerms
              ? "border-accent/50 bg-accent/15 text-ink"
              : "border-line bg-canvas text-ink-muted hover:text-ink"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-accent" />
          <span>Bilingual exam terms: {bilingualTerms ? "On" : "Off"}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-ink-muted">Coaching style</span>
          <div
            role="group"
            aria-label="Boss coaching style"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas p-1"
          >
            {STYLES.map((style) => {
              const active = coachingStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onCoachingStyleChange(style)}
                  title={COACHING_STYLE_META[style].description}
                  className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    active ? "bg-elevated text-ink shadow-sm" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {COACHING_STYLE_META[style].label}
                </button>
              );
            })}
          </div>
          {!compact && (
            <span className="text-xs text-ink-muted">
              {COACHING_STYLE_META[coachingStyle].description}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {onReadingLevelChange && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-ink-muted">Reading level</span>
              <div
                role="group"
                aria-label="Reading level"
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas p-1"
              >
                {READING_LEVELS.map((lvl) => {
                  const active = readingLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onReadingLevelChange(lvl)}
                      title={READING_LEVEL_META[lvl].description}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active ? "bg-accent text-accent-ink shadow-sm" : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {READING_LEVEL_META[lvl].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <label
              htmlFor="boss-voice-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted"
            >
              <Mic className="h-3.5 w-3.5 text-accent" />
              Boss voice
            </label>
            <select
              id="boss-voice-select"
              value={voiceId}
              onChange={(e) => onVoiceIdChange(e.target.value as BossVoiceId)}
              className="rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              {VOICES.map((id) => (
                <option key={id} value={id}>
                  {BOSS_VOICE_META[id].label} — {BOSS_VOICE_META[id].tone}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
