export type LanguageCode = "en" | "hi" | "te";

export type UserGender = "male" | "female";

export type DifficultyMode = "practice" | "standard" | "viva";

export type CoachingStyle = "mentor" | "rival" | "examiner";

export type ReadingLevel = "kids" | "school" | "exam";

export type BossVoiceId =
  | "auto"
  | "Charon"
  | "Fenrir"
  | "Puck"
  | "Kore"
  | "Aoede"
  | "Zephyr";

export type BattleStatus = "active" | "victory" | "defeat" | "aborted";

export type BossArtKey = "entropy" | "cell" | "scholar";

export interface RubricConcept {
  concept_id: string;
  title: string;
  key_points: string[];
  expected_diagram_hint: string;
  misconception_trap: string;
  max_damage: number;
}

export interface BossCard {
  boss_id: string;
  created_at: string;
  source_title: string;
  language: LanguageCode;
  user_gender?: UserGender;
  is_weak_spot_rematch?: boolean;
  boss_name: string;
  boss_title: string;
  persona_prompt: string;
  opening_riddle: string;
  max_hp: number;
  art_key: BossArtKey;
  rubric_concepts: RubricConcept[];
}

export interface ConceptMastery {
  damage_dealt: number;
  verified_by_sketch: boolean;
  feedback: string;
}

export interface CombatLogEntry {
  id: string;
  ts: string;
  actor: "student" | "boss" | "system";
  action: "deal_damage" | "counter_attack" | "sketch_check" | "hint" | "status";
  delta_hp: number;
  concept_title?: string;
  summary: string;
}

export interface SketchFeedback {
  status: "correct" | "partial" | "missing";
  labels_found: string[];
  missing_or_wrong: string[];
  next_step: string;
}

export interface ConceptLesson {
  concept_id: string;
  title: string;
  plain_summary: string;
  character_narration?: string;
  visual_prompt?: string;
  step_by_step: string[];
  analogy: string;
  worked_example: string;
  common_mistake: string;
  quick_check: string;
}

export interface StudyGuide {
  boss_id: string;
  language: LanguageCode;
  bilingual_terms: boolean;
  reading_level?: ReadingLevel;
  overview: string;
  lessons: ConceptLesson[];
  generated_at: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface WarmupQuiz {
  boss_id: string;
  language: LanguageCode;
  reading_level: ReadingLevel;
  questions: QuizQuestion[];
  generated_at: string;
}

export interface TranscriptMessage {
  id: string;
  role: "student" | "boss" | "system";
  text: string;
  ts: string;
  sketchAttached?: boolean;
  sketchPreviewDataUrl?: string;
  sketchFeedback?: SketchFeedback;
  lesson?: ConceptLesson;
}

export interface BattleState {
  battle_id: string;
  boss_id: string;
  language: LanguageCode;
  difficulty?: DifficultyMode;
  bilingual_terms?: boolean;
  coaching_style?: CoachingStyle;
  reading_level?: ReadingLevel;
  voice_id?: BossVoiceId;
  hints_used?: number;
  status: BattleStatus;
  boss_hp: number;
  boss_max_hp: number;
  student_hp: number;
  student_max_hp: number;
  turns_count: number;
  concepts_mastered: Record<string, ConceptMastery>;
  combat_log: CombatLogEntry[];
  started_at: string;
  ended_at?: string;
}

export interface SavedBattleRecord {
  battle: BattleState;
  boss: BossCard;
  mastery_percent: number;
  weak_concepts: string[];
}

export interface GauntletSession {
  id: string;
  bosses: BossCard[];
  currentIndex: number;
  results: SavedBattleRecord[];
  startedAt: string;
}

export interface SamplePack {
  id: string;
  title: string;
  subject: string;
  art_key: BossArtKey;
  summary: string;
  notes_text: string;
}

export const LANGUAGE_META: Record<
  LanguageCode,
  { label: string; nativeLabel: string; description: string }
> = {
  en: {
    label: "English",
    nativeLabel: "English",
    description: "Clear academic RPG dialogue in English.",
  },
  hi: {
    label: "Hindi",
    nativeLabel: "हिन्दी",
    description: "Natural spoken Hindi with technical terms preserved.",
  },
  te: {
    label: "Telugu",
    nativeLabel: "తెలుగు",
    description: "Natural spoken Telugu with scientific terms preserved.",
  },
};

export const GENDER_META: Record<UserGender, { label: string }> = {
  male: { label: "Male" },
  female: { label: "Female" },
};

export interface DifficultyConfig {
  label: string;
  shortLabel: string;
  description: string;
  studentMaxHp: number;
  counterMin: number;
  counterMax: number;
  hintsAllowed: number;
  battleSeconds: number;
  turnTimerSeconds: number;
}

export const DIFFICULTY_META: Record<DifficultyMode, DifficultyConfig> = {
  practice: {
    label: "Practice",
    shortLabel: "Practice",
    description: "Gentle pacing, extra shield, unlimited hints, no turn clock.",
    studentMaxHp: 120,
    counterMin: 5,
    counterMax: 12,
    hintsAllowed: 99,
    battleSeconds: 720,
    turnTimerSeconds: 0,
  },
  standard: {
    label: "Standard",
    shortLabel: "Standard",
    description: "Balanced Socratic duel with 3 hints and an 8-minute clock.",
    studentMaxHp: 100,
    counterMin: 10,
    counterMax: 25,
    hintsAllowed: 3,
    battleSeconds: 480,
    turnTimerSeconds: 0,
  },
  viva: {
    label: "Viva Exam",
    shortLabel: "Viva",
    description: "Strict oral examiner, heavy counters, 1 hint, 45s per answer.",
    studentMaxHp: 85,
    counterMin: 15,
    counterMax: 30,
    hintsAllowed: 1,
    battleSeconds: 300,
    turnTimerSeconds: 45,
  },
};

export const COACHING_STYLE_META: Record<
  CoachingStyle,
  { label: string; description: string }
> = {
  mentor: {
    label: "Mentor",
    description: "Encouraging, patient Socratic guide.",
  },
  rival: {
    label: "Rival",
    description: "Dramatic, witty challenger energy.",
  },
  examiner: {
    label: "Examiner",
    description: "Crisp, formal viva-style scrutiny.",
  },
};

export const READING_LEVEL_META: Record<
  ReadingLevel,
  { label: string; shortLabel: string; description: string }
> = {
  kids: {
    label: "Kids",
    shortLabel: "Kids",
    description: "Simple everyday words and fun examples (ages 8–12).",
  },
  school: {
    label: "School",
    shortLabel: "School",
    description: "Clear middle/high school explanations with key terms.",
  },
  exam: {
    label: "Exam",
    shortLabel: "Exam",
    description: "Full textbook terms, formulas, and exam-level depth.",
  },
};

export const BOSS_VOICE_META: Record<
  BossVoiceId,
  { label: string; tone: string }
> = {
  auto: { label: "Auto (match Boss)", tone: "Matches portrait" },
  Charon: { label: "Charon", tone: "Deep, resonant" },
  Fenrir: { label: "Fenrir", tone: "Bold, forceful" },
  Puck: { label: "Puck", tone: "Lively, sharp" },
  Kore: { label: "Kore", tone: "Poised, clear" },
  Aoede: { label: "Aoede", tone: "Warm, expressive" },
  Zephyr: { label: "Zephyr", tone: "Calm, crisp" },
};

export const BOSS_ART_URLS: Record<BossArtKey, string> = {
  entropy: "/src/assets/images/boss_lord_entropy_1798448419609.jpg",
  cell: "/src/assets/images/boss_cell_warden_1798448417203.jpg",
  scholar: "/src/assets/images/boss_scholar_guardian_1798448419981.jpg",
};

export const BOSS_ART_URLS_FEMALE: Record<BossArtKey, string> = {
  entropy: "/src/assets/images/boss_lady_entropy_1798450323293.jpg",
  cell: "/src/assets/images/boss_bio_matriarch_1798450323207.jpg",
  scholar: "/src/assets/images/boss_kinetic_oracle_1798450324571.jpg",
};

export function getBossArtUrl(artKey: BossArtKey, userGender?: UserGender): string {
  const palette = userGender === "female" ? BOSS_ART_URLS_FEMALE : BOSS_ART_URLS;
  return palette[artKey] || palette.scholar;
}

export const ARENA_BACKDROP_URL =
  "/src/assets/images/arena_observatory_bg_1798448421351.jpg";
