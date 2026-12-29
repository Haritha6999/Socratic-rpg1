import React, { useRef, useState } from "react";
import { ArrowRight, BookOpen, FileUp, Loader2, Play, Upload } from "lucide-react";
import {
  GENDER_META,
  LANGUAGE_META,
  type BossCard,
  type BossVoiceId,
  type CoachingStyle,
  type DifficultyMode,
  type LanguageCode,
  type ReadingLevel,
  type SamplePack,
  type UserGender,
} from "../../shared/types.ts";
import type { ThemeId } from "../lib/theme.ts";
import { BattleSettingsBar } from "./BattleSettingsBar.tsx";
import { BossPortrait } from "./BossPortrait.tsx";
import { GenderPicker, GenderPromptModal } from "./GenderPicker.tsx";
import { ThemePicker } from "./ThemePicker.tsx";

interface SummonViewProps {
  samples: SamplePack[];
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  userGender: UserGender | null;
  onUserGenderChange: (gender: UserGender) => void;
  difficulty: DifficultyMode;
  onDifficultyChange: (mode: DifficultyMode) => void;
  bilingualTerms: boolean;
  onBilingualChange: (enabled: boolean) => void;
  coachingStyle: CoachingStyle;
  onCoachingStyleChange: (style: CoachingStyle) => void;
  readingLevel: ReadingLevel;
  onReadingLevelChange: (level: ReadingLevel) => void;
  voiceId: BossVoiceId;
  onVoiceIdChange: (voiceId: BossVoiceId) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  activeBoss: BossCard | null;
  summoning: boolean;
  tailoring: boolean;
  error: string | null;
  onSummon: (payload: {
    title: string;
    notesText?: string;
    fileData?: string;
    fileMime?: string;
    fileName?: string;
    language: LanguageCode;
    userGender: UserGender;
  }) => void;
  onTailorBoss: (boss: BossCard, gender: UserGender) => void;
  onStudyBoss: (boss: BossCard) => void;
  onStartBattle: (boss: BossCard) => void;
}

export const SummonView: React.FC<SummonViewProps> = ({
  samples,
  language,
  onLanguageChange,
  userGender,
  onUserGenderChange,
  difficulty,
  onDifficultyChange,
  bilingualTerms,
  onBilingualChange,
  coachingStyle,
  onCoachingStyleChange,
  readingLevel,
  onReadingLevelChange,
  voiceId,
  onVoiceIdChange,
  theme,
  onThemeChange,
  activeBoss,
  summoning,
  tailoring,
  error,
  onSummon,
  onTailorBoss,
  onStudyBoss,
  onStartBattle,
}) => {
  const [title, setTitle] = useState(samples[0]?.title || "Laws of Thermodynamics & Entropy");
  const [notesText, setNotesText] = useState(samples[0]?.notes_text || "");
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mime: string;
    base64: string;
    previewUrl?: string;
    sizeKb: number;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [genderPromptOpen, setGenderPromptOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLoadSample = (sample: SamplePack) => {
    setUploadedFile(null);
    setFileError(null);
    setTitle(sample.title);
    setNotesText(sample.notes_text);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || lower.endsWith(".pdf");
    const isJpeg =
      file.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg");
    const isPng = file.type === "image/png" || lower.endsWith(".png");
    const isWebp = file.type === "image/webp" || lower.endsWith(".webp");
    const isImage = isJpeg || isPng || isWebp;
    const isText =
      file.type.startsWith("text/") || lower.endsWith(".txt") || lower.endsWith(".md");

    if (!isPdf && !isImage && !isText) {
      setFileError("Upload a .pdf, .jpg, .png, .webp, .txt, or .md file.");
      return;
    }
    const maxBytes = isImage ? 10 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFileError(
        isImage ? "Note photo must be smaller than 10 MB." : "File must be smaller than 15 MB."
      );
      return;
    }

    if (isText) {
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || "").slice(0, 40000);
        setUploadedFile(null);
        setTitle(file.name.replace(/\.[^.]+$/, ""));
        setNotesText(content);
      };
      reader.readAsText(file);
    } else {
      const resolvedMime = isPdf
        ? "application/pdf"
        : isPng
          ? "image/png"
          : isWebp
            ? "image/webp"
            : "image/jpeg";
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const base64 = dataUrl.split(",")[1] || "";
        setTitle(file.name.replace(/\.[^.]+$/, ""));
        setUploadedFile({
          name: file.name,
          mime: resolvedMime,
          base64,
          previewUrl: isImage ? dataUrl : undefined,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const dispatchSummon = (selectedGender: UserGender) => {
    if (uploadedFile) {
      onSummon({
        title,
        fileData: uploadedFile.base64,
        fileMime: uploadedFile.mime,
        fileName: uploadedFile.name,
        language,
        userGender: selectedGender,
      });
      return;
    }
    onSummon({
      title,
      notesText,
      language,
      userGender: selectedGender,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userGender) {
      setGenderPromptOpen(true);
      return;
    }
    dispatchSummon(userGender);
  };

  const handlePromptSelect = (gender: UserGender) => {
    onUserGenderChange(gender);
    setGenderPromptOpen(false);
    dispatchSummon(gender);
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-8 flex flex-col gap-5 border-b border-line pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm text-ink-muted">
            Learn first with simple explanations, pictures, voice, and drawings
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            Turn passive notes into a living Boss battle.
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
            Upload a textbook PDF, note photo, or class notes. Learn each idea in simple everyday
            words, then beat the Boss by explaining it out loud or drawing a quick picture.
          </p>
        </div>

        {/* Profile, Language & Background Theme Controls */}
        <div className="flex flex-wrap shrink-0 items-end gap-3">
          <div>
            <p className="mb-2 text-xs text-ink-muted">Player profile</p>
            <GenderPicker value={userGender} onChange={onUserGenderChange} />
          </div>

          <div>
            <p className="mb-2 text-xs text-ink-muted">Background theme</p>
            <ThemePicker value={theme} onChange={onThemeChange} />
          </div>

          <div>
            <p className="mb-2 text-xs text-ink-muted">Dialogue language</p>
            <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1">
              {(["en", "hi", "te"] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLanguageChange(code)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    language === code
                      ? "bg-elevated text-ink shadow-sm"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {LANGUAGE_META[code].nativeLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Exam Pressure Mode, Coaching Style, Voice & Bilingual Terms */}
      <div className="mb-6">
        <BattleSettingsBar
          difficulty={difficulty}
          onDifficultyChange={onDifficultyChange}
          bilingualTerms={bilingualTerms}
          onBilingualChange={onBilingualChange}
          coachingStyle={coachingStyle}
          onCoachingStyleChange={onCoachingStyleChange}
          readingLevel={readingLevel}
          onReadingLevelChange={onReadingLevelChange}
          voiceId={voiceId}
          onVoiceIdChange={onVoiceIdChange}
        />
      </div>

      {/* Balanced 2-Zone Workbench */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-ink">1. Study Material</h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              PDF (15 MB) · Photo (10 MB) · TXT/MD
            </span>
          </div>

          <div className="mt-5">
            <p className="mb-2.5 text-xs text-ink-muted">Quick-load a topic</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {samples.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(sample)}
                  className="rounded-lg border border-line bg-surface-alt px-3 py-2.5 text-left transition-colors hover:border-accent/60 hover:bg-elevated"
                >
                  <p className="text-xs font-medium text-accent">{sample.subject}</p>
                  <p className="mt-0.5 truncate text-xs text-ink">{sample.title}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="topic-title"
                className="mb-1.5 block text-xs font-medium text-ink-muted"
              >
                Topic title
              </label>
              <input
                id="topic-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Laws of Thermodynamics & Entropy"
                className="w-full rounded-lg border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                required
              />
            </div>

            {uploadedFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-success/50 bg-canvas p-4">
                <div className="flex min-w-0 items-center gap-3">
                  {uploadedFile.previewUrl ? (
                    <img
                      src={uploadedFile.previewUrl}
                      alt="Uploaded study note preview"
                      className="h-14 w-14 shrink-0 rounded-md border border-line object-cover"
                    />
                  ) : (
                    <FileUp className="h-5 w-5 shrink-0 text-success" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{uploadedFile.name}</p>
                    <p className="font-mono text-xs text-ink-muted tabular-nums">
                      {uploadedFile.previewUrl ? "Note photo" : "PDF"} · {uploadedFile.sizeKb} KB
                      ready to parse
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadedFile(null)}
                  className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-elevated hover:text-ink"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <label htmlFor="notes-textarea" className="text-xs font-medium text-ink-muted">
                    Lecture notes or syllabus text
                  </label>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {notesText.length.toLocaleString()} / 40,000
                  </span>
                </div>
                <textarea
                  id="notes-textarea"
                  rows={8}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  placeholder="Paste your chapter notes, definitions, or questions here (at least 50 characters)..."
                  className="arena-scroll w-full rounded-lg border border-line-strong bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                  required
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <Upload className="h-4 w-4 text-ink-muted" />
                  Upload File
                </button>
              </div>

              <button
                type="submit"
                disabled={summoning || (!uploadedFile && notesText.trim().length < 50)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
              >
                {summoning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Boss...
                  </>
                ) : (
                  <>
                    Create Boss
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>

            {(fileError || error) && (
              <p className="rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-sm text-danger-ink">
                {fileError || error}
              </p>
            )}
          </form>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-ink">
              2. Generated Boss & Rubric
            </h2>
            {activeBoss && (
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                {activeBoss.rubric_concepts.length} concepts · {activeBoss.max_hp} HP
                {activeBoss.user_gender ? ` · ${GENDER_META[activeBoss.user_gender].label}` : ""}
              </span>
            )}
          </div>

          {activeBoss ? (
            <div className="mt-5 space-y-5">
              {!activeBoss.user_gender && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-canvas p-3.5">
                  <div>
                    <p className="text-xs font-medium text-ink">
                      Select Male or Female for this Boss & rubric
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      Updates persona, pronouns, opening riddle, and rubric phrasing.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {tailoring && <Loader2 className="h-4 w-4 animate-spin text-accent" />}
                    <GenderPicker
                      compact
                      disabled={tailoring}
                      value={userGender}
                      onChange={(g) => {
                        onUserGenderChange(g);
                        onTailorBoss(activeBoss, g);
                      }}
                    />
                  </div>
                </div>
              )}

              {activeBoss.user_gender && userGender && activeBoss.user_gender !== userGender && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-3.5">
                  <p className="text-xs text-ink-muted">
                    Generated for{" "}
                    <span className="font-medium text-ink">
                      {GENDER_META[activeBoss.user_gender].label}
                    </span>
                    . Tailor it for{" "}
                    <span className="font-medium text-ink">
                      {GENDER_META[userGender].label}
                    </span>
                    ?
                  </p>
                  <button
                    type="button"
                    disabled={tailoring}
                    onClick={() => onTailorBoss(activeBoss, userGender)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-surface-alt px-3 py-1.5 text-xs font-medium text-ink hover:bg-elevated disabled:opacity-50"
                  >
                    {tailoring && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Update Boss & Rubric
                  </button>
                </div>
              )}

              <BossPortrait
                artKey={activeBoss.art_key}
                userGender={activeBoss.user_gender}
                bossName={activeBoss.boss_name}
                bossTitle={activeBoss.boss_title}
                hp={activeBoss.max_hp}
                maxHp={activeBoss.max_hp}
              />

              <div className="rounded-lg border border-line bg-canvas p-4">
                <p className="text-xs font-medium text-accent">Opening challenge</p>
                <p className="mt-1.5 font-display text-lg leading-snug text-ink">
                  &ldquo;{activeBoss.opening_riddle}&rdquo;
                </p>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium text-ink-muted">Active grading rubric</p>
                <div className="divide-y divide-line rounded-lg border border-line bg-canvas">
                  {activeBoss.rubric_concepts.map((concept, idx) => (
                    <div key={concept.concept_id} className="p-3.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-medium text-ink">
                          {idx + 1}. {concept.title}
                        </p>
                        <span className="shrink-0 font-mono text-xs text-accent tabular-nums">
                          {concept.max_damage} HP
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        Sketch hint: {concept.expected_diagram_hint}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onStudyBoss(activeBoss)}
                  className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-accent/50 bg-accent/10 px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-accent/20"
                >
                  <BookOpen className="h-4 w-4 text-accent" />
                  Study First
                </button>
                <button
                  type="button"
                  onClick={() => onStartBattle(activeBoss)}
                  className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-danger px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-danger-hover"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Battle
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <BossPortrait
                artKey="entropy"
                userGender={userGender ?? undefined}
                bossName={userGender === "female" ? "Lady Entropy" : "Lord Entropy"}
                bossTitle={
                  userGender === "female"
                    ? "Empress of Heat Death · Thermodynamics"
                    : "Preview Guardian · Thermodynamics"
                }
                hp={100}
                maxHp={100}
              />
              <div className="mt-5 rounded-lg border border-line bg-canvas p-4">
                <p className="text-sm font-medium text-ink">Ready to summon</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  Pick a study pack on the left, paste notes, or upload a PDF, text/Markdown file,
                  or handwritten note photo, then click Create Boss. Use Study First to learn with
                  character-guided lessons and diagrams before stepping into battle.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4 text-xs text-ink-muted">
                <div>
                  <p className="font-mono text-sm font-medium text-ink">01</p>
                  <p className="mt-1">Visual Study Mode</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-medium text-ink">02</p>
                  <p className="mt-1">Voice &amp; sketch duels</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-medium text-ink">03</p>
                  <p className="mt-1">EN · HI · TE dialogue</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
      <GenderPromptModal
        open={genderPromptOpen}
        busy={summoning}
        onSelect={handlePromptSelect}
        onClose={() => setGenderPromptOpen(false)}
      />
    </div>
  );
};
