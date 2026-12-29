import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import type {
  BossCard,
  BossVoiceId,
  CoachingStyle,
  DifficultyMode,
  LanguageCode,
  SavedBattleRecord,
  UserGender,
} from "../../shared/types.ts";
import type { ThemeId } from "./theme.ts";
import { db, handleFirestoreError, OperationType } from "./firebase.ts";

export interface SyncedPreferences {
  theme: ThemeId;
  language: LanguageCode;
  userGender?: UserGender;
  difficulty: DifficultyMode;
  bilingualTerms: boolean;
  coachingStyle: CoachingStyle;
  voiceId: BossVoiceId;
  displayName?: string;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 120);
  return cleaned || `id-${Date.now().toString(36)}`;
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function pushUserPreferences(
  userId: string,
  prefs: SyncedPreferences
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: userId,
      theme: prefs.theme,
      language: prefs.language,
      difficulty: prefs.difficulty,
      bilingualTerms: Boolean(prefs.bilingualTerms),
      coachingStyle: prefs.coachingStyle,
      voiceId: prefs.voiceId,
      updatedAt: serverTimestamp(),
    };
    if (prefs.displayName) {
      payload.displayName = prefs.displayName.slice(0, 100);
    }
    if (prefs.userGender === "male" || prefs.userGender === "female") {
      payload.userGender = prefs.userGender;
    }
    await setDoc(doc(db, "users", userId), payload, { merge: false });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pullUserPreferences(
  userId: string
): Promise<Partial<SyncedPreferences> | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      theme: data.theme as ThemeId | undefined,
      language: data.language as LanguageCode | undefined,
      userGender: data.userGender as UserGender | undefined,
      difficulty: data.difficulty as DifficultyMode | undefined,
      bilingualTerms:
        typeof data.bilingualTerms === "boolean" ? data.bilingualTerms : undefined,
      coachingStyle: data.coachingStyle as CoachingStyle | undefined,
      voiceId: data.voiceId as BossVoiceId | undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function pushBossCard(userId: string, boss: BossCard): Promise<void> {
  const bossId = sanitizeId(boss.boss_id);
  const path = `users/${userId}/bosses/${bossId}`;
  try {
    const safeConcepts = boss.rubric_concepts.slice(0, 8).map((c) => ({
      concept_id: String(c.concept_id).slice(0, 60),
      title: String(c.title).slice(0, 120),
      key_points: c.key_points.slice(0, 6).map((p) => String(p).slice(0, 300)),
      expected_diagram_hint: String(c.expected_diagram_hint).slice(0, 300),
      misconception_trap: String(c.misconception_trap).slice(0, 300),
      max_damage: Math.max(5, Math.min(60, Math.round(Number(c.max_damage) || 25))),
    }));
    const computedMaxHp = safeConcepts.reduce((sum, c) => sum + c.max_damage, 0);

    const payload: Record<string, unknown> = {
      ownerId: userId,
      boss_id: bossId,
      created_at: String(boss.created_at || new Date().toISOString()).slice(0, 64),
      source_title: String(boss.source_title || "Study Notes").slice(0, 120),
      language: boss.language,
      boss_name: String(boss.boss_name || "Guardian").slice(0, 80),
      boss_title: String(boss.boss_title || "Keeper of Concepts").slice(0, 120),
      persona_prompt: String(boss.persona_prompt || "").slice(0, 1000),
      opening_riddle: String(boss.opening_riddle || "").slice(0, 600),
      max_hp: Math.max(1, Math.min(500, computedMaxHp)),
      art_key: boss.art_key,
      rubric_concepts: safeConcepts,
      updatedAt: serverTimestamp(),
    };
    if (boss.user_gender === "male" || boss.user_gender === "female") {
      payload.user_gender = boss.user_gender;
    }
    if (typeof boss.is_weak_spot_rematch === "boolean") {
      payload.is_weak_spot_rematch = boss.is_weak_spot_rematch;
    }

    await setDoc(doc(db, "users", userId, "bosses", bossId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function pullBossCards(userId: string): Promise<BossCard[]> {
  const path = `users/${userId}/bosses`;
  try {
    const q = query(
      collection(db, "users", userId, "bosses"),
      where("ownerId", "==", userId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          boss_id: String(data.boss_id || d.id),
          created_at: String(data.created_at || new Date().toISOString()),
          source_title: String(data.source_title || "Study Notes"),
          language: data.language as LanguageCode,
          ...(data.user_gender ? { user_gender: data.user_gender as UserGender } : {}),
          ...(typeof data.is_weak_spot_rematch === "boolean"
            ? { is_weak_spot_rematch: data.is_weak_spot_rematch }
            : {}),
          boss_name: String(data.boss_name || "Guardian"),
          boss_title: String(data.boss_title || ""),
          persona_prompt: String(data.persona_prompt || ""),
          opening_riddle: String(data.opening_riddle || ""),
          max_hp: Number(data.max_hp || 100),
          art_key: data.art_key as BossCard["art_key"],
          rubric_concepts: Array.isArray(data.rubric_concepts)
            ? (data.rubric_concepts as BossCard["rubric_concepts"])
            : [],
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function pushBattleRecord(
  userId: string,
  record: SavedBattleRecord
): Promise<void> {
  const battleId = sanitizeId(record.battle.battle_id);
  const path = `users/${userId}/battles/${battleId}`;
  try {
    const cleanBattle = stripUndefined(record.battle);
    const cleanBoss = stripUndefined(record.boss);
    await setDoc(doc(db, "users", userId, "battles", battleId), {
      ownerId: userId,
      battle_id: battleId,
      mastery_percent: Math.max(0, Math.min(100, Math.round(record.mastery_percent || 0))),
      weak_concepts: record.weak_concepts.slice(0, 10).map((s) => String(s).slice(0, 120)),
      battle: cleanBattle,
      boss: cleanBoss,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function pullBattleRecords(userId: string): Promise<SavedBattleRecord[]> {
  const path = `users/${userId}/battles`;
  try {
    const q = query(
      collection(db, "users", userId, "battles"),
      where("ownerId", "==", userId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          battle: data.battle as SavedBattleRecord["battle"],
          boss: data.boss as SavedBattleRecord["boss"],
          mastery_percent: Number(data.mastery_percent || 0),
          weak_concepts: Array.isArray(data.weak_concepts)
            ? (data.weak_concepts as string[])
            : [],
        };
      })
      .sort((a, b) =>
        String(b.battle.started_at || "").localeCompare(String(a.battle.started_at || ""))
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteRemoteBossCard(userId: string, bossId: string): Promise<void> {
  const safeId = sanitizeId(bossId);
  const path = `users/${userId}/bosses/${safeId}`;
  try {
    await deleteDoc(doc(db, "users", userId, "bosses", safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteRemoteBattleRecord(userId: string, battleId: string): Promise<void> {
  const safeId = sanitizeId(battleId);
  const path = `users/${userId}/battles/${safeId}`;
  try {
    await deleteDoc(doc(db, "users", userId, "battles", safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

