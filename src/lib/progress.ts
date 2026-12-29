const PROGRESS_KEY = "socratic_rpg_progress_v1";

export interface LearnerBadge {
  id: string;
  label: string;
  description: string;
  earned: boolean;
}

export interface LearnerProgress {
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  lessonsRead: number;
  quizzesCompleted: number;
  quizPerfects: number;
  battlesCompleted: number;
  battlesWon: number;
  sketchesUsed: number;
  explainUsed: number;
}

const DEFAULT_PROGRESS: LearnerProgress = {
  xp: 0,
  streakDays: 0,
  lastActiveDate: null,
  lessonsRead: 0,
  quizzesCompleted: 0,
  quizPerfects: 0,
  battlesCompleted: 0,
  battlesWon: 0,
  sketchesUsed: 0,
  explainUsed: 0,
};

function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

export function loadProgress(): LearnerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<LearnerProgress>;
    return {
      xp: Math.max(0, Number(parsed.xp) || 0),
      streakDays: Math.max(0, Number(parsed.streakDays) || 0),
      lastActiveDate: typeof parsed.lastActiveDate === "string" ? parsed.lastActiveDate : null,
      lessonsRead: Math.max(0, Number(parsed.lessonsRead) || 0),
      quizzesCompleted: Math.max(0, Number(parsed.quizzesCompleted) || 0),
      quizPerfects: Math.max(0, Number(parsed.quizPerfects) || 0),
      battlesCompleted: Math.max(0, Number(parsed.battlesCompleted) || 0),
      battlesWon: Math.max(0, Number(parsed.battlesWon) || 0),
      sketchesUsed: Math.max(0, Number(parsed.sketchesUsed) || 0),
      explainUsed: Math.max(0, Number(parsed.explainUsed) || 0),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

function saveProgress(next: LearnerProgress): LearnerProgress {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function bumpStreak(current: LearnerProgress): LearnerProgress {
  const today = todayKey();
  if (current.lastActiveDate === today) {
    return current;
  }
  if (current.lastActiveDate === yesterdayKey()) {
    return {
      ...current,
      streakDays: current.streakDays + 1,
      lastActiveDate: today,
    };
  }
  return {
    ...current,
    streakDays: 1,
    lastActiveDate: today,
  };
}

export type ProgressEvent =
  | { type: "lesson_done" }
  | { type: "explain_used" }
  | { type: "quiz_done"; perfect: boolean }
  | { type: "battle_done"; won: boolean; usedSketch: boolean };

export function recordProgressEvent(event: ProgressEvent): LearnerProgress {
  const base = bumpStreak(loadProgress());
  const next: LearnerProgress = { ...base };

  switch (event.type) {
    case "lesson_done":
      next.xp += 15;
      next.lessonsRead += 1;
      break;
    case "explain_used":
      next.xp += 10;
      next.explainUsed += 1;
      break;
    case "quiz_done":
      next.xp += event.perfect ? 40 : 25;
      next.quizzesCompleted += 1;
      if (event.perfect) next.quizPerfects += 1;
      break;
    case "battle_done":
      next.xp += event.won ? 80 : 30;
      if (event.usedSketch) {
        next.xp += 20;
        next.sketchesUsed += 1;
      }
      next.battlesCompleted += 1;
      if (event.won) next.battlesWon += 1;
      break;
  }

  return saveProgress(next);
}

export function getLevelInfo(xp: number): {
  level: number;
  xpInLevel: number;
  xpPerLevel: number;
  percent: number;
} {
  const xpPerLevel = 100;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const xpInLevel = xp % xpPerLevel;
  const percent = Math.round((xpInLevel / xpPerLevel) * 100);
  return { level, xpInLevel, xpPerLevel, percent };
}

export function getBadges(progress: LearnerProgress): LearnerBadge[] {
  return [
    {
      id: "first_steps",
      label: "First Steps",
      description: "Finish your first lesson or battle.",
      earned: progress.lessonsRead + progress.battlesCompleted + progress.quizzesCompleted >= 1,
    },
    {
      id: "daily_streak",
      label: "Daily Streak",
      description: "Learn 2 or more days in a row.",
      earned: progress.streakDays >= 2,
    },
    {
      id: "curious_learner",
      label: "Curious Learner",
      description: "Ask for an explanation or read 3 lessons.",
      earned: progress.explainUsed >= 1 || progress.lessonsRead >= 3,
    },
    {
      id: "quiz_ready",
      label: "Quiz Ready",
      description: "Finish a Quick Warm-Up Quiz.",
      earned: progress.quizzesCompleted >= 1,
    },
    {
      id: "drawing_pro",
      label: "Drawing Pro",
      description: "Explain an idea with a sketch.",
      earned: progress.sketchesUsed >= 1,
    },
    {
      id: "boss_slayer",
      label: "Boss Defeated",
      description: "Win your first Boss battle.",
      earned: progress.battlesWon >= 1,
    },
  ];
}
