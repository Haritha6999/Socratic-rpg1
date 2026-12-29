import {
  BOSS_VOICE_META,
  type BossCard,
  type BossVoiceId,
  type CoachingStyle,
  type DifficultyMode,
  type ReadingLevel,
  type SavedBattleRecord,
  type UserGender,
} from "../../shared/types.ts";

const BOSSES_KEY = "socratic_rpg_bosses_v1";
const HISTORY_KEY = "socratic_rpg_history_v1";
const USER_GENDER_KEY = "socratic_rpg_user_gender_v1";
const DIFFICULTY_KEY = "socratic_rpg_difficulty_v1";
const BILINGUAL_KEY = "socratic_rpg_bilingual_v1";
const COACHING_KEY = "socratic_rpg_coaching_v1";
const READING_LEVEL_KEY = "socratic_rpg_reading_level_v1";
const VOICE_KEY = "socratic_rpg_voice_v1";

export function loadReadingLevel(): ReadingLevel {
  try {
    const raw = localStorage.getItem(READING_LEVEL_KEY);
    if (raw === "kids" || raw === "school" || raw === "exam") {
      return raw;
    }
    return "kids";
  } catch {
    return "kids";
  }
}

export function saveReadingLevel(level: ReadingLevel): void {
  try {
    localStorage.setItem(READING_LEVEL_KEY, level);
  } catch {
    // ignore storage quota errors
  }
}

export function loadCoachingStyle(): CoachingStyle {
  try {
    const raw = localStorage.getItem(COACHING_KEY);
    if (raw === "mentor" || raw === "rival" || raw === "examiner") {
      return raw;
    }
    return "rival";
  } catch {
    return "rival";
  }
}

export function saveCoachingStyle(style: CoachingStyle): void {
  try {
    localStorage.setItem(COACHING_KEY, style);
  } catch {
    // ignore storage quota errors
  }
}

export function loadVoiceId(): BossVoiceId {
  try {
    const raw = localStorage.getItem(VOICE_KEY);
    if (raw && raw in BOSS_VOICE_META) {
      return raw as BossVoiceId;
    }
    return "auto";
  } catch {
    return "auto";
  }
}

export function saveVoiceId(voiceId: BossVoiceId): void {
  try {
    localStorage.setItem(VOICE_KEY, voiceId);
  } catch {
    // ignore storage quota errors
  }
}

export function loadDifficulty(): DifficultyMode {
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY);
    if (raw === "practice" || raw === "standard" || raw === "viva") {
      return raw;
    }
    return "standard";
  } catch {
    return "standard";
  }
}

export function saveDifficulty(mode: DifficultyMode): void {
  try {
    localStorage.setItem(DIFFICULTY_KEY, mode);
  } catch {
    // ignore storage quota errors
  }
}

export function loadBilingualTerms(): boolean {
  try {
    const raw = localStorage.getItem(BILINGUAL_KEY);
    if (raw === "false") return false;
    return true;
  } catch {
    return true;
  }
}

export function saveBilingualTerms(enabled: boolean): void {
  try {
    localStorage.setItem(BILINGUAL_KEY, String(enabled));
  } catch {
    // ignore storage quota errors
  }
}

export function loadUserGender(): UserGender | null {
  try {
    const raw = localStorage.getItem(USER_GENDER_KEY);
    if (raw === "male" || raw === "female") {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserGender(gender: UserGender): void {
  try {
    localStorage.setItem(USER_GENDER_KEY, gender);
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedBosses(): BossCard[] {
  try {
    const raw = localStorage.getItem(BOSSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BossCard[]) : [];
  } catch {
    return [];
  }
}

export function saveBossCard(boss: BossCard): BossCard[] {
  const existing = loadSavedBosses().filter((b) => b.boss_id !== boss.boss_id);
  const next = [boss, ...existing].slice(0, 12);
  try {
    localStorage.setItem(BOSSES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadBattleHistory(): SavedBattleRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBattleRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveBattleRecord(record: SavedBattleRecord): SavedBattleRecord[] {
  const existing = loadBattleHistory().filter(
    (r) => r.battle.battle_id !== record.battle.battle_id
  );
  const next = [record, ...existing].slice(0, 20);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteBossCard(bossId: string): BossCard[] {
  const next = loadSavedBosses().filter((b) => b.boss_id !== bossId);
  try {
    localStorage.setItem(BOSSES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteBattleRecord(battleId: string): SavedBattleRecord[] {
  const next = loadBattleHistory().filter((r) => r.battle.battle_id !== battleId);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

const STUDY_GUIDES_KEY = "socratic_rpg_study_guides_v3";

export function loadStudyGuide(
  bossId: string,
  language: string,
  bilingualTerms: boolean,
  readingLevel: ReadingLevel = "kids"
): import("../../shared/types.ts").StudyGuide | null {
  try {
    const raw = localStorage.getItem(STUDY_GUIDES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, import("../../shared/types.ts").StudyGuide>;
    const key = `${bossId}::${language}::${bilingualTerms ? "bi" : "mono"}::${readingLevel}`;
    return map[key] ?? null;
  } catch {
    return null;
  }
}

export function saveStudyGuide(guide: import("../../shared/types.ts").StudyGuide): void {
  try {
    const raw = localStorage.getItem(STUDY_GUIDES_KEY);
    const map = raw
      ? (JSON.parse(raw) as Record<string, import("../../shared/types.ts").StudyGuide>)
      : {};
    const level = guide.reading_level || "kids";
    const key = `${guide.boss_id}::${guide.language}::${guide.bilingual_terms ? "bi" : "mono"}::${level}`;
    map[key] = guide;
    const entries = Object.entries(map).slice(-12);
    localStorage.setItem(STUDY_GUIDES_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage quota errors
  }
}

