import {
  DIFFICULTY_META,
  type BattleState,
  type BossCard,
  type BossVoiceId,
  type CoachingStyle,
  type ConceptMastery,
  type DifficultyMode,
  type LanguageCode,
  type ReadingLevel,
  type RubricConcept,
  type SavedBattleRecord,
  type UserGender,
} from "./types.ts";

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function initializeBattleState(
  battleId: string,
  boss: BossCard,
  options?: {
    difficulty?: DifficultyMode;
    bilingualTerms?: boolean;
    coachingStyle?: CoachingStyle;
    readingLevel?: ReadingLevel;
    voiceId?: BossVoiceId;
  }
): BattleState {
  const difficulty: DifficultyMode =
    options?.difficulty && options.difficulty in DIFFICULTY_META
      ? options.difficulty
      : "standard";
  const cfg = DIFFICULTY_META[difficulty];

  const mastery: Record<string, ConceptMastery> = {};
  for (const concept of boss.rubric_concepts) {
    mastery[concept.concept_id] = {
      damage_dealt: 0,
      verified_by_sketch: false,
      feedback: "",
    };
  }

  return {
    battle_id: battleId,
    boss_id: boss.boss_id,
    language: boss.language,
    difficulty,
    bilingual_terms: Boolean(options?.bilingualTerms),
    coaching_style: options?.coachingStyle || "rival",
    reading_level: options?.readingLevel || "kids",
    voice_id: options?.voiceId || "auto",
    hints_used: 0,
    status: "active",
    boss_hp: boss.max_hp,
    boss_max_hp: boss.max_hp,
    student_hp: cfg.studentMaxHp,
    student_max_hp: cfg.studentMaxHp,
    turns_count: 0,
    concepts_mastered: mastery,
    combat_log: [
      {
        id: makeId(),
        ts: new Date().toISOString(),
        actor: "boss",
        action: "status",
        delta_hp: 0,
        summary: `${boss.boss_name} enters the arena (${cfg.label}) with ${boss.max_hp} HP.`,
      },
    ],
    started_at: new Date().toISOString(),
  };
}

export interface DealDamageResult {
  status: "ok" | "ignored" | "rejected" | "already_mastered";
  reason?: string;
  damage_applied?: number;
  boss_hp: number;
  battle_status: BattleState["status"];
  remaining_concepts?: string[];
  concept_title?: string;
}

/**
 * Deterministic server-side combat validation preventing prompt-injection over-damage
 * and strictly capping total damage per rubric concept to max_damage.
 */
export function applyDealDamage(
  battle: BattleState,
  boss: BossCard,
  conceptId: string,
  requestedDamage: number,
  evaluationNote: string,
  usedSketch = false
): DealDamageResult {
  if (battle.status !== "active") {
    return {
      status: "ignored",
      reason: "Battle has already ended.",
      boss_hp: battle.boss_hp,
      battle_status: battle.status,
    };
  }

  const concept = boss.rubric_concepts.find((c) => c.concept_id === conceptId);
  if (!concept) {
    return {
      status: "rejected",
      reason: `Unknown concept_id '${conceptId}'. Valid IDs: ${boss.rubric_concepts
        .map((c) => c.concept_id)
        .join(", ")}`,
      boss_hp: battle.boss_hp,
      battle_status: battle.status,
    };
  }

  if (!battle.concepts_mastered[conceptId]) {
    battle.concepts_mastered[conceptId] = {
      damage_dealt: 0,
      verified_by_sketch: false,
      feedback: "",
    };
  }

  const mastery = battle.concepts_mastered[conceptId];
  const remainingForConcept = Math.max(0, concept.max_damage - mastery.damage_dealt);
  if (remainingForConcept === 0) {
    return {
      status: "already_mastered",
      reason: `Concept '${concept.title}' is already fully mastered. Challenge the student on a different remaining concept.`,
      boss_hp: battle.boss_hp,
      battle_status: battle.status,
    };
  }

  const safeRequested = Number.isFinite(requestedDamage) ? Math.round(requestedDamage) : 15;
  // Floor at 5, then strictly cap at remainingForConcept so damage never overflows concept max_damage
  const clamped = Math.min(Math.max(5, safeRequested), remainingForConcept);
  const cleanNote = String(evaluationNote || "Clear explanation").trim().slice(0, 220);

  mastery.damage_dealt += clamped;
  if (usedSketch) {
    mastery.verified_by_sketch = true;
  }
  mastery.feedback = cleanNote;

  battle.boss_hp = Math.max(0, battle.boss_hp - clamped);
  battle.turns_count += 1;
  battle.combat_log.push({
    id: makeId(),
    ts: new Date().toISOString(),
    actor: "student",
    action: usedSketch ? "sketch_check" : "deal_damage",
    delta_hp: -clamped,
    concept_title: concept.title,
    summary: cleanNote,
  });

  if (battle.boss_hp === 0) {
    battle.status = "victory";
    battle.ended_at = new Date().toISOString();
    battle.combat_log.push({
      id: makeId(),
      ts: new Date().toISOString(),
      actor: "system",
      action: "status",
      delta_hp: 0,
      summary: `Victory. ${boss.boss_name} has been defeated through reasoned mastery.`,
    });
  }

  const remainingConcepts = boss.rubric_concepts
    .filter((c) => (battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) < c.max_damage)
    .map((c) => c.concept_id);

  return {
    status: "ok",
    damage_applied: clamped,
    boss_hp: battle.boss_hp,
    battle_status: battle.status,
    remaining_concepts: remainingConcepts,
    concept_title: concept.title,
  };
}

export interface CounterAttackResult {
  status: "ok" | "ignored";
  reason?: string;
  damage_taken?: number;
  student_hp: number;
  battle_status: BattleState["status"];
}

export function applyBossCounterAttack(
  battle: BattleState,
  boss: BossCard,
  requestedDamage: number,
  misconceptionNoted: string,
  socraticHint: string
): CounterAttackResult {
  if (battle.status !== "active") {
    return {
      status: "ignored",
      reason: "Battle has already ended.",
      student_hp: battle.student_hp,
      battle_status: battle.status,
    };
  }

  const difficulty: DifficultyMode =
    battle.difficulty && battle.difficulty in DIFFICULTY_META
      ? battle.difficulty
      : "standard";
  const cfg = DIFFICULTY_META[difficulty];
  const safeRequested = Number.isFinite(requestedDamage) ? Math.round(requestedDamage) : 15;
  const clamped = Math.max(cfg.counterMin, Math.min(safeRequested, cfg.counterMax));
  const cleanMisconception = String(misconceptionNoted || "Incomplete reasoning").trim().slice(0, 140);
  const cleanHint = String(socraticHint || "Re-examine the core mechanism.").trim().slice(0, 160);

  battle.student_hp = Math.max(0, battle.student_hp - clamped);
  battle.turns_count += 1;
  battle.combat_log.push({
    id: makeId(),
    ts: new Date().toISOString(),
    actor: "boss",
    action: "counter_attack",
    delta_hp: -clamped,
    summary: `${cleanMisconception} — Hint: ${cleanHint}`,
  });

  if (battle.student_hp === 0) {
    battle.status = "defeat";
    battle.ended_at = new Date().toISOString();
    battle.combat_log.push({
      id: makeId(),
      ts: new Date().toISOString(),
      actor: "system",
      action: "status",
      delta_hp: 0,
      summary: `Shield broken by ${boss.boss_name}. Review weak concepts and challenge again.`,
    });
  }

  return {
    status: "ok",
    damage_taken: clamped,
    student_hp: battle.student_hp,
    battle_status: battle.status,
  };
}

export function computeMasteryStats(battle: BattleState, boss: BossCard): {
  masteryPercent: number;
  weakConcepts: string[];
} {
  const dealt = Math.max(0, battle.boss_max_hp - battle.boss_hp);
  const masteryPercent = Math.round((dealt / Math.max(1, battle.boss_max_hp)) * 100);
  const weakConcepts = boss.rubric_concepts
    .filter((c) => (battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) < c.max_damage)
    .map((c) => c.title);
  return { masteryPercent, weakConcepts };
}

/**
 * Constructs a focused mini-Boss targeting only unmastered concepts from a finished battle.
 */
export function buildWeakSpotBoss(record: SavedBattleRecord): BossCard | null {
  const remaining = record.boss.rubric_concepts.filter(
    (c) => (record.battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) < c.max_damage
  );
  if (remaining.length === 0) {
    return null;
  }

  const baseName = record.boss.boss_name.replace(/\s*\(Weak Spots\)$/i, "");
  const totalHp = remaining.reduce((sum, c) => sum + c.max_damage, 0);
  const focusTitles = remaining.map((c) => c.title).join(", ");
  const firstConcept = remaining[0];

  return {
    ...record.boss,
    boss_id: `weakspot-${record.battle.battle_id.slice(0, 8)}-${makeId()}`,
    created_at: new Date().toISOString(),
    is_weak_spot_rematch: true,
    boss_name: `${baseName} (Weak Spots)`,
    boss_title: `Focused Revision · ${remaining.length} concept${remaining.length === 1 ? "" : "s"}`,
    persona_prompt: `${record.boss.persona_prompt} Focus relentlessly on the student's previously missed concepts (${focusTitles}) and verify true causal mastery.`,
    opening_riddle: `You escaped last time without mastering ${firstConcept.title}. Prove you understand it now—and avoid this trap: ${firstConcept.misconception_trap}`,
    max_hp: totalHp,
    rubric_concepts: remaining,
  };
}

/**
 * Gathers unique weak concepts across all past battles into one focused review BossCard.
 */
export function buildCombinedWeakSpotBoss(
  history: SavedBattleRecord[],
  language: LanguageCode,
  userGender?: UserGender
): BossCard | null {
  const seen = new Set<string>();
  const collected: RubricConcept[] = [];

  for (const record of history) {
    for (const c of record.boss.rubric_concepts) {
      const dealt = record.battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0;
      const key = c.title.trim().toLowerCase();
      if (dealt < c.max_damage && !seen.has(key)) {
        seen.add(key);
        collected.push({
          ...c,
          concept_id: `review_${collected.length + 1}_${c.concept_id}`.slice(0, 40),
        });
        if (collected.length >= 6) break;
      }
    }
    if (collected.length >= 6) break;
  }

  if (collected.length === 0) return null;
  const totalHp = collected.reduce((sum, c) => sum + c.max_damage, 0);
  const first = collected[0];

  return {
    boss_id: `weakspot-all-${language}-${collected.length}`,
    created_at: new Date().toISOString(),
    source_title: "My Weak-Spot Review",
    language,
    ...(userGender ? { user_gender: userGender } : {}),
    is_weak_spot_rematch: true,
    boss_name: userGender === "female" ? "Mentor Mira (Review)" : "Coach Orion (Review)",
    boss_title: `All Weak Spots · ${collected.length} topic${collected.length === 1 ? "" : "s"}`,
    persona_prompt:
      "A calm, encouraging review coach helping the student master the exact topics they missed in earlier battles.",
    opening_riddle: `Let's turn tricky spots into wins! Ready to tackle "${first.title}" in your own words?`,
    max_hp: totalHp,
    art_key: "scholar",
    rubric_concepts: collected,
  };
}
