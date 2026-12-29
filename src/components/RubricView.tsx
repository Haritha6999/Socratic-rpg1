import React, { useEffect, useState } from "react";
import { BookOpen, Download, Loader2, Pencil, Play, Plus, Save, Sparkles, Trash2, X } from "lucide-react";
import {
  GENDER_META,
  LANGUAGE_META,
  type BossCard,
  type CoachingStyle,
  type ReadingLevel,
  type RubricConcept,
  type UserGender,
} from "../../shared/types.ts";
import { downloadFlashcardsCsv } from "../lib/flashcards.ts";
import { GenderPicker } from "./GenderPicker.tsx";
import { StudyGuidePanel } from "./StudyGuidePanel.tsx";
import { WarmupQuizPanel } from "./WarmupQuizPanel.tsx";

interface RubricViewProps {
  boss: BossCard | null;
  userGender: UserGender | null;
  onUserGenderChange: (gender: UserGender) => void;
  bilingualTerms: boolean;
  coachingStyle: CoachingStyle;
  readingLevel: ReadingLevel;
  onReadingLevelChange: (level: ReadingLevel) => void;
  onLessonDone?: () => void;
  onQuizCompleted?: (perfect: boolean) => void;
  initialTab?: "rubric" | "study" | "quiz";
  tailoring: boolean;
  error: string | null;
  onTailorBoss: (boss: BossCard, gender: UserGender) => void;
  onUpdateBoss: (updated: BossCard) => void;
  onStartBattle: (boss: BossCard) => void;
  onGoSummon: () => void;
}

interface EditableConceptDraft {
  concept_id: string;
  title: string;
  max_damage: number;
  key_points_text: string;
  misconception_trap: string;
  expected_diagram_hint: string;
}

function toDrafts(concepts: RubricConcept[]): EditableConceptDraft[] {
  return concepts.map((c) => ({
    concept_id: c.concept_id,
    title: c.title,
    max_damage: c.max_damage,
    key_points_text: c.key_points.join("\n"),
    misconception_trap: c.misconception_trap,
    expected_diagram_hint: c.expected_diagram_hint,
  }));
}

export const RubricView: React.FC<RubricViewProps> = ({
  boss,
  userGender,
  onUserGenderChange,
  bilingualTerms,
  coachingStyle,
  readingLevel,
  onReadingLevelChange,
  onLessonDone,
  onQuizCompleted,
  initialTab = "study",
  tailoring,
  error,
  onTailorBoss,
  onUpdateBoss,
  onStartBattle,
  onGoSummon,
}) => {
  const [tab, setTab] = useState<"rubric" | "study" | "quiz">(initialTab);
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<EditableConceptDraft[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, boss?.boss_id]);

  useEffect(() => {
    setEditing(false);
    setEditError(null);
    setSavedNotice(false);
    if (boss) {
      setDrafts(toDrafts(boss.rubric_concepts));
    }
  }, [boss?.boss_id]);

  if (!boss) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-4 py-12 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-ink">No Active Rubric</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Summon a Boss from your study notes first to inspect its grading criteria, sketch hints,
          and misconception traps.
        </p>
        <button
          type="button"
          onClick={onGoSummon}
          className="mt-6 whitespace-nowrap rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
        >
          Go to Summon
        </button>
      </div>
    );
  }

  const handleSelectGender = (gender: UserGender) => {
    onUserGenderChange(gender);
    if (boss.user_gender !== gender) {
      setEditing(false);
      onTailorBoss(boss, gender);
    }
  };

  const handleBeginEdit = () => {
    setDrafts(toDrafts(boss.rubric_concepts));
    setEditError(null);
    setSavedNotice(false);
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setEditError(null);
    setDrafts(toDrafts(boss.rubric_concepts));
  };

  const updateDraft = (index: number, patch: Partial<EditableConceptDraft>) => {
    setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  };

  const handleAddConcept = () => {
    if (drafts.length >= 8) return;
    setDrafts((prev) => [
      ...prev,
      {
        concept_id: `custom-${Date.now().toString(36)}-${prev.length + 1}`,
        title: "",
        max_damage: 25,
        key_points_text: "",
        misconception_trap: "",
        expected_diagram_hint: "",
      },
    ]);
  };

  const handleRemoveConcept = (index: number) => {
    if (drafts.length <= 1) return;
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveRubric = () => {
    setEditError(null);
    const cleanedConcepts: RubricConcept[] = [];
    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i];
      const title = d.title.trim();
      if (!title) {
        setEditError(`Concept 0${i + 1} needs a title.`);
        return;
      }
      const keyPoints = d.key_points_text
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 6);
      if (keyPoints.length === 0) {
        setEditError(`Concept 0${i + 1} needs at least one required reasoning point.`);
        return;
      }
      const maxDamage = Math.max(5, Math.min(60, Math.round(Number(d.max_damage) || 25)));
      cleanedConcepts.push({
        concept_id: d.concept_id || `concept-${i + 1}`,
        title: title.slice(0, 120),
        max_damage: maxDamage,
        key_points: keyPoints.map((p) => p.slice(0, 300)),
        misconception_trap:
          d.misconception_trap.trim().slice(0, 300) ||
          "Avoid vague claims without explaining the underlying cause.",
        expected_diagram_hint:
          d.expected_diagram_hint.trim().slice(0, 300) ||
          "Sketch the key components, direction of flow, and labels.",
      });
    }

    const totalHp = cleanedConcepts.reduce((sum, c) => sum + c.max_damage, 0);
    const updatedBoss: BossCard = {
      ...boss,
      max_hp: Math.max(1, Math.min(500, totalHp)),
      rubric_concepts: cleanedConcepts,
    };
    onUpdateBoss(updatedBoss);
    setEditing(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const draftTotalHp = drafts.reduce(
    (sum, d) => sum + Math.max(5, Math.min(60, Math.round(Number(d.max_damage) || 25))),
    0
  );

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs text-ink-muted">
            {boss.source_title} · {LANGUAGE_META[boss.language].label} ·{" "}
            {editing ? draftTotalHp : boss.max_hp} Total HP
            {boss.user_gender ? ` · Tailored for ${GENDER_META[boss.user_gender].label}` : ""}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
            {boss.boss_name} Grading Rubric
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadFlashcardsCsv(boss)}
            disabled={editing}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-elevated disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-accent" />
            Export Flashcards (.csv)
          </button>

          {!editing && tab === "rubric" && (
            <button
              type="button"
              onClick={handleBeginEdit}
              disabled={tailoring}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-3.5 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-elevated disabled:opacity-45"
            >
              <Pencil className="h-3.5 w-3.5 text-accent" />
              Edit Rubric
            </button>
          )}

          <button
            type="button"
            onClick={() => onStartBattle(boss)}
            disabled={tailoring || editing}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-danger px-5 py-2.5 text-sm font-semibold text-white hover:bg-danger-hover disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Battle
          </button>
        </div>
      </div>

      {/* Mode switcher: Study Guide vs Warm-Up Quiz vs Topics */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div
          className="inline-flex flex-wrap rounded-lg border border-line-strong bg-surface p-1"
          role="tablist"
          aria-label="Learn section tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "study"}
            onClick={() => {
              setEditing(false);
              setTab("study");
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "study"
                ? "bg-accent text-accent-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Study Mode
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "quiz"}
            onClick={() => {
              setEditing(false);
              setTab("quiz");
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "quiz"
                ? "bg-accent text-accent-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Warm-Up Quiz
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "rubric"}
            onClick={() => setTab("rubric")}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "rubric"
                ? "bg-accent text-accent-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Topics &amp; Rubric
          </button>
        </div>
      </div>

      {tab === "study" ? (
        <StudyGuidePanel
          boss={boss}
          bilingualTerms={bilingualTerms}
          coachingStyle={coachingStyle}
          readingLevel={readingLevel}
          onReadingLevelChange={onReadingLevelChange}
          onLessonDone={onLessonDone}
          onOpenWarmupQuiz={() => setTab("quiz")}
          onStartBattle={onStartBattle}
        />
      ) : tab === "quiz" ? (
        <WarmupQuizPanel
          boss={boss}
          readingLevel={readingLevel}
          bilingualTerms={bilingualTerms}
          onQuizCompleted={(perfect) => onQuizCompleted?.(perfect)}
          onStartBattle={onStartBattle}
        />
      ) : (
        <>

      {/* Player gender check / tailoring control */}
      <div
        className={`mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
          !boss.user_gender ? "border-accent/45 bg-surface" : "border-line bg-surface"
        }`}
      >
        <div>
          <p className="text-sm font-medium text-ink">
            {boss.user_gender
              ? `Tailored for ${GENDER_META[boss.user_gender].label}`
              : "Select Male or Female to tailor this Boss and rubric"}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {tailoring
              ? "Updating Boss character, opening question, and study topics..."
              : "Matches pronouns, style, and examples while keeping all the real facts."}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {tailoring && <Loader2 className="h-4 w-4 animate-spin text-accent" />}
          <GenderPicker
            value={boss.user_gender ?? userGender}
            disabled={tailoring || editing}
            onChange={handleSelectGender}
          />
        </div>
      </div>

      {savedNotice && (
        <p className="mb-6 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success">
          Rubric changes saved. Boss HP updated to {boss.max_hp} HP.
        </p>
      )}

      {(error || editError) && (
        <p className="mb-6 rounded-lg border border-danger/40 bg-danger/10 px-4 py-2.5 text-sm text-danger-ink">
          {editError || error}
        </p>
      )}

      {editing ? (
        <div className="space-y-4">
          <div className="divide-y divide-line rounded-xl border border-accent/40 bg-surface">
            {drafts.map((draft, idx) => (
              <div key={draft.concept_id} className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs text-accent tabular-nums">
                    Concept 0{idx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-ink-muted">
                      HP weight
                      <input
                        type="number"
                        min={5}
                        max={60}
                        step={5}
                        value={draft.max_damage}
                        onChange={(e) =>
                          updateDraft(idx, { max_damage: Number(e.target.value) || 5 })
                        }
                        className="w-20 rounded-lg border border-line-strong bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={drafts.length <= 1}
                      onClick={() => handleRemoveConcept(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line-strong px-2.5 py-1.5 text-xs text-ink-muted transition-colors hover:border-danger/50 hover:text-danger disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-5">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        Concept title
                      </label>
                      <input
                        type="text"
                        value={draft.title}
                        maxLength={120}
                        onChange={(e) => updateDraft(idx, { title: e.target.value })}
                        placeholder="e.g., Gibbs Free Energy"
                        className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        Misconception trap to avoid
                      </label>
                      <textarea
                        rows={2}
                        maxLength={300}
                        value={draft.misconception_trap}
                        onChange={(e) =>
                          updateDraft(idx, { misconception_trap: e.target.value })
                        }
                        placeholder="Common mistake the Boss should challenge..."
                        className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 md:col-span-7">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        Required reasoning points (one per line, up to 6)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.key_points_text}
                        onChange={(e) => updateDraft(idx, { key_points_text: e.target.value })}
                        placeholder={"State the causal relationship\nInclude the governing equation\nExplain boundary conditions"}
                        className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs leading-relaxed text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        Recommended sketch hint
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={draft.expected_diagram_hint}
                        onChange={(e) =>
                          updateDraft(idx, { expected_diagram_hint: e.target.value })
                        }
                        placeholder="Draw energy diagram with reactants, products, and activation peak"
                        className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              disabled={drafts.length >= 8}
              onClick={handleAddConcept}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-elevated disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5 text-accent" />
              Add Concept ({drafts.length}/8)
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-ink-muted hover:bg-elevated hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRubric}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
              >
                <Save className="h-3.5 w-3.5" />
                Save Rubric ({draftTotalHp} HP)
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-line rounded-xl border border-line bg-surface">
          {boss.rubric_concepts.map((concept, idx) => (
            <div key={concept.concept_id} className="grid grid-cols-1 gap-4 p-5 md:grid-cols-12">
              <div className="md:col-span-5">
                <p className="font-mono text-xs text-accent tabular-nums">
                  Concept 0{idx + 1} · {concept.max_damage} HP
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-ink">
                  {concept.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  Trap to avoid: {concept.misconception_trap}
                </p>
              </div>
              <div className="md:col-span-7">
                <p className="text-xs font-medium text-ink-muted">Required reasoning points</p>
                <ul className="mt-2 space-y-1.5 text-sm text-ink">
                  {concept.key_points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-muted">
                  Recommended sketch: {concept.expected_diagram_hint}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
};

