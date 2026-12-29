import { useEffect, useRef, useState } from "react";
import { Cloud, CloudOff, Download, Loader2, LogOut, Play, X } from "lucide-react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import type {
  BattleState,
  BossCard,
  BossVoiceId,
  CoachingStyle,
  DifficultyMode,
  GauntletSession,
  LanguageCode,
  ReadingLevel,
  SamplePack,
  SavedBattleRecord,
  UserGender,
} from "../shared/types.ts";
import { SAMPLE_PACKS, getPrebuiltBosses } from "../shared/samples.ts";
import {
  buildCombinedWeakSpotBoss,
  buildWeakSpotBoss,
  computeMasteryStats,
} from "../shared/combat.ts";
import {
  deleteBattleRecord,
  deleteBossCard,
  loadBattleHistory,
  loadBilingualTerms,
  loadCoachingStyle,
  loadDifficulty,
  loadReadingLevel,
  loadSavedBosses,
  loadUserGender,
  loadVoiceId,
  saveBattleRecord,
  saveBilingualTerms,
  saveBossCard,
  saveCoachingStyle,
  saveDifficulty,
  saveReadingLevel,
  saveUserGender,
  saveVoiceId,
} from "./lib/storage.ts";
import {
  loadProgress,
  recordProgressEvent,
  type LearnerProgress,
} from "./lib/progress.ts";
import { applyTheme, loadSavedTheme, type ThemeId } from "./lib/theme.ts";
import { auth, googleProvider } from "./lib/firebase.ts";
import {
  deleteRemoteBattleRecord,
  deleteRemoteBossCard,
  pullBattleRecords,
  pullBossCards,
  pullUserPreferences,
  pushBattleRecord,
  pushBossCard,
  pushUserPreferences,
  type SyncedPreferences,
} from "./lib/cloudSync.ts";
import { SummonView } from "./components/SummonView.tsx";
import { BattleArena } from "./components/BattleArena.tsx";
import { DebriefView } from "./components/DebriefView.tsx";
import { HistoryView } from "./components/HistoryView.tsx";
import { RubricView } from "./components/RubricView.tsx";
import { ArenaLobby } from "./components/ArenaLobby.tsx";
import { ThemePicker } from "./components/ThemePicker.tsx";

type ViewName = "summon" | "arena" | "rubric" | "history" | "debrief";

function mergeBossLists(local: BossCard[], remote: BossCard[]): BossCard[] {
  const byId = new Map<string, BossCard>();
  for (const b of remote) byId.set(b.boss_id, b);
  for (const b of local) {
    if (!byId.has(b.boss_id)) {
      byId.set(b.boss_id, b);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .slice(0, 20);
}

function mergeHistoryLists(
  local: SavedBattleRecord[],
  remote: SavedBattleRecord[]
): SavedBattleRecord[] {
  const byId = new Map<string, SavedBattleRecord>();
  for (const r of remote) byId.set(r.battle.battle_id, r);
  for (const r of local) {
    if (!byId.has(r.battle.battle_id)) {
      byId.set(r.battle.battle_id, r);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) =>
      String(b.battle.started_at || "").localeCompare(String(a.battle.started_at || ""))
    )
    .slice(0, 30);
}

export default function App() {
  const [view, setView] = useState<ViewName>("summon");
  const [theme, setTheme] = useState<ThemeId>(() => loadSavedTheme());
  const [samples, setSamples] = useState<SamplePack[]>(SAMPLE_PACKS);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [userGender, setUserGender] = useState<UserGender | null>(() => loadUserGender());
  const [difficulty, setDifficulty] = useState<DifficultyMode>(() => loadDifficulty());
  const [bilingualTerms, setBilingualTerms] = useState<boolean>(() => loadBilingualTerms());
  const [coachingStyle, setCoachingStyle] = useState<CoachingStyle>(() => loadCoachingStyle());
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>(() => loadReadingLevel());
  const [voiceId, setVoiceId] = useState<BossVoiceId>(() => loadVoiceId());
  const [progress, setProgress] = useState<LearnerProgress>(() => loadProgress());

  const [savedBosses, setSavedBosses] = useState<BossCard[]>([]);
  const [history, setHistory] = useState<SavedBattleRecord[]>([]);

  const [activeBoss, setActiveBoss] = useState<BossCard | null>(null);
  const [activeBattle, setActiveBattle] = useState<BattleState | null>(null);
  const [debriefRecord, setDebriefRecord] = useState<SavedBattleRecord | null>(null);
  const [gauntlet, setGauntlet] = useState<GauntletSession | null>(null);

  const [summoning, setSummoning] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [startingBattle, setStartingBattle] = useState(false);
  const [summonError, setSummonError] = useState<string | null>(null);
  const [rubricTab, setRubricTab] = useState<"rubric" | "study" | "quiz">("study");
  const [showDemoModal, setShowDemoModal] = useState(false);

  // Firebase Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const prefsRef = useRef<SyncedPreferences>({
    theme,
    language,
    userGender: userGender ?? undefined,
    difficulty,
    bilingualTerms,
    coachingStyle,
    voiceId,
  });

  useEffect(() => {
    prefsRef.current = {
      theme,
      language,
      userGender: userGender ?? undefined,
      difficulty,
      bilingualTerms,
      coachingStyle,
      voiceId,
      displayName: user?.displayName ?? undefined,
    };
  }, [theme, language, userGender, difficulty, bilingualTerms, coachingStyle, voiceId, user]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const loadedBosses = loadSavedBosses();
    setSavedBosses(loadedBosses);
    if (loadedBosses.length > 0) {
      setActiveBoss(loadedBosses[0]);
    }
    setHistory(loadBattleHistory());

    fetch("/api/samples")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.samples && Array.isArray(data.samples)) {
          setSamples(data.samples);
        }
      })
      .catch(() => {
        // fallback stays bundled SAMPLE_PACKS
      });
  }, []);

  // Subscribe to Firebase Auth and auto-pull synced data on sign-in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);

      if (!nextUser || !nextUser.emailVerified) {
        return;
      }

      setSyncBusy(true);
      try {
        const [remotePrefs, remoteBosses, remoteHistory] = await Promise.all([
          pullUserPreferences(nextUser.uid),
          pullBossCards(nextUser.uid),
          pullBattleRecords(nextUser.uid),
        ]);

        if (remotePrefs) {
          if (remotePrefs.theme) setTheme(remotePrefs.theme);
          if (remotePrefs.language) setLanguage(remotePrefs.language);
          if (remotePrefs.userGender === "male" || remotePrefs.userGender === "female") {
            setUserGender(remotePrefs.userGender);
            saveUserGender(remotePrefs.userGender);
          }
          if (remotePrefs.difficulty) {
            setDifficulty(remotePrefs.difficulty);
            saveDifficulty(remotePrefs.difficulty);
          }
          if (typeof remotePrefs.bilingualTerms === "boolean") {
            setBilingualTerms(remotePrefs.bilingualTerms);
            saveBilingualTerms(remotePrefs.bilingualTerms);
          }
          if (remotePrefs.coachingStyle) {
            setCoachingStyle(remotePrefs.coachingStyle);
            saveCoachingStyle(remotePrefs.coachingStyle);
          }
          if (remotePrefs.voiceId) {
            setVoiceId(remotePrefs.voiceId);
            saveVoiceId(remotePrefs.voiceId);
          }
        }

        const localBosses = loadSavedBosses();
        const mergedBosses = mergeBossLists(localBosses, remoteBosses);
        setSavedBosses(mergedBosses);
        if (mergedBosses.length > 0) {
          setActiveBoss((curr) => curr ?? mergedBosses[0]);
        }

        const localHistory = loadBattleHistory();
        const mergedHistory = mergeHistoryLists(localHistory, remoteHistory);
        setHistory(mergedHistory);

        // Cache merged remote items locally for offline resilience
        for (const b of mergedBosses.slice(0, 12).reverse()) {
          saveBossCard(b);
        }
        for (const r of mergedHistory.slice(0, 20).reverse()) {
          saveBattleRecord(r);
        }
      } catch {
        setSyncError("Could not sync with cloud right now. Local data is still available.");
      } finally {
        setSyncBusy(false);
      }
    });
    return () => unsub();
  }, []);

  const syncPrefsIfSignedIn = (patch: Partial<SyncedPreferences>) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const merged: SyncedPreferences = {
      ...prefsRef.current,
      ...patch,
      displayName: current.displayName ?? undefined,
    };
    prefsRef.current = merged;
    void pushUserPreferences(current.uid, merged).catch(() => {
      setSyncError("Could not save preference to cloud.");
    });
  };

  const syncBossIfSignedIn = (boss: BossCard) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    void pushBossCard(current.uid, boss).catch(() => {
      setSyncError("Could not sync Boss to cloud.");
    });
  };

  const syncBattleIfSignedIn = (record: SavedBattleRecord) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    void pushBattleRecord(current.uid, record).catch(() => {
      setSyncError("Could not sync battle scorecard to cloud.");
    });
  };

  const handleSignIn = async () => {
    setSyncError(null);
    setSyncBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user && !cred.user.emailVerified) {
        setSyncError("Please verify your Google email to enable cloud sync.");
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setSyncError("Google sign-in could not complete. Local mode remains active.");
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSignOut = async () => {
    setSyncError(null);
    try {
      await signOut(auth);
    } catch {
      setSyncError("Could not sign out right now.");
    }
  };

  const handleThemeChange = (next: ThemeId) => {
    setTheme(next);
    syncPrefsIfSignedIn({ theme: next });
  };

  const handleLanguageChange = (next: LanguageCode) => {
    setLanguage(next);
    syncPrefsIfSignedIn({ language: next });
  };

  const handleUserGenderChange = (gender: UserGender) => {
    setUserGender(gender);
    saveUserGender(gender);
    setSummonError(null);
    syncPrefsIfSignedIn({ userGender: gender });
  };

  const handleDifficultyChange = (mode: DifficultyMode) => {
    setDifficulty(mode);
    saveDifficulty(mode);
    syncPrefsIfSignedIn({ difficulty: mode });
  };

  const handleBilingualChange = (enabled: boolean) => {
    setBilingualTerms(enabled);
    saveBilingualTerms(enabled);
    syncPrefsIfSignedIn({ bilingualTerms: enabled });
  };

  const handleCoachingStyleChange = (style: CoachingStyle) => {
    setCoachingStyle(style);
    saveCoachingStyle(style);
    syncPrefsIfSignedIn({ coachingStyle: style });
  };

  const handleVoiceIdChange = (nextVoice: BossVoiceId) => {
    setVoiceId(nextVoice);
    saveVoiceId(nextVoice);
    syncPrefsIfSignedIn({ voiceId: nextVoice });
  };

  const handleReadingLevelChange = (nextLevel: ReadingLevel) => {
    setReadingLevel(nextLevel);
    saveReadingLevel(nextLevel);
  };

  const handleSummon = async (payload: {
    title: string;
    notesText?: string;
    fileData?: string;
    fileMime?: string;
    fileName?: string;
    language: LanguageCode;
    userGender: UserGender;
  }) => {
    setSummonError(null);
    setSummoning(true);
    try {
      const res = await fetch("/api/bosses/summon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, readingLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate Boss from notes.");
      }
      const boss = data.boss as BossCard;
      setActiveBoss(boss);
      setSavedBosses(saveBossCard(boss));
      syncBossIfSignedIn(boss);
    } catch (err) {
      setSummonError(err instanceof Error ? err.message : "Boss generation failed.");
    } finally {
      setSummoning(false);
    }
  };

  const handleTailorBoss = async (bossToTailor: BossCard, gender: UserGender) => {
    setSummonError(null);
    setTailoring(true);
    try {
      const res = await fetch("/api/bosses/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boss: bossToTailor, userGender: gender, readingLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not tailor Boss and rubric.");
      }
      const updated = data.boss as BossCard;
      setActiveBoss(updated);
      setSavedBosses(saveBossCard(updated));
      syncBossIfSignedIn(updated);
    } catch (err) {
      setSummonError(err instanceof Error ? err.message : "Could not tailor Boss and rubric.");
    } finally {
      setTailoring(false);
    }
  };

  const handleUpdateBoss = (updated: BossCard) => {
    setActiveBoss(updated);
    setSavedBosses(saveBossCard(updated));
    syncBossIfSignedIn(updated);
  };

  const startBattleWithBoss = async (boss: BossCard, keepGauntlet: boolean) => {
    setSummonError(null);
    setStartingBattle(true);
    if (!keepGauntlet) {
      setGauntlet(null);
    }
    try {
      const res = await fetch("/api/battles/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boss,
          difficulty,
          bilingualTerms,
          coachingStyle,
          readingLevel,
          voiceId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start battle.");
      }
      setActiveBoss(boss);
      setActiveBattle(data.battle as BattleState);
      setView("arena");
    } catch (err) {
      setSummonError(err instanceof Error ? err.message : "Could not start battle.");
    } finally {
      setStartingBattle(false);
    }
  };

  const handleStartBattle = async (boss: BossCard) => {
    await startBattleWithBoss(boss, false);
  };

  const handleStartGauntlet = async (bosses: BossCard[]) => {
    if (bosses.length < 2) return;
    const session: GauntletSession = {
      id: `gauntlet-${Date.now().toString(36)}`,
      bosses,
      currentIndex: 0,
      results: [],
      startedAt: new Date().toISOString(),
    };
    setGauntlet(session);
    await startBattleWithBoss(bosses[0], true);
  };

  const handleNextGauntletBoss = () => {
    if (!gauntlet) return;
    const nextIdx = gauntlet.currentIndex + 1;
    if (nextIdx >= gauntlet.bosses.length) return;
    const nextSession: GauntletSession = {
      ...gauntlet,
      currentIndex: nextIdx,
    };
    setGauntlet(nextSession);
    void startBattleWithBoss(gauntlet.bosses[nextIdx], true);
  };

  const handleRematchWeakSpots = (record: SavedBattleRecord) => {
    const miniBoss = buildWeakSpotBoss(record);
    if (!miniBoss) {
      void handleStartBattle(record.boss);
      return;
    }
    void handleStartBattle(miniBoss);
  };

  const handleFinishBattle = (finalBattle: BattleState) => {
    if (!activeBoss) {
      setView("summon");
      return;
    }
    const { masteryPercent, weakConcepts } = computeMasteryStats(finalBattle, activeBoss);
    const record: SavedBattleRecord = {
      battle: finalBattle,
      boss: activeBoss,
      mastery_percent: masteryPercent,
      weak_concepts: weakConcepts,
    };

    const isEmptyAbortedRun =
      finalBattle.status === "aborted" && finalBattle.turns_count === 0 && masteryPercent === 0;

    if (!isEmptyAbortedRun) {
      setHistory(saveBattleRecord(record));
      syncBattleIfSignedIn(record);
      const usedSketch = Object.values(finalBattle.concepts_mastered).some(
        (m) => m.verified_by_sketch
      );
      setProgress(
        recordProgressEvent({
          type: "battle_done",
          won: finalBattle.status === "victory",
          usedSketch,
        })
      );
    }

    if (gauntlet) {
      const updatedResults = [...gauntlet.results, record];
      setGauntlet({
        ...gauntlet,
        results: updatedResults,
      });
    }

    setDebriefRecord(record);
    setActiveBattle(null);
    setView("debrief");
  };

  const handleDeleteBoss = (bossId: string) => {
    const next = deleteBossCard(bossId);
    setSavedBosses(next);
    if (activeBoss?.boss_id === bossId) {
      setActiveBoss(next[0] ?? null);
    }
    const current = auth.currentUser;
    if (current && current.emailVerified) {
      void deleteRemoteBossCard(current.uid, bossId).catch(() => {
        setSyncError("Could not delete Boss from cloud.");
      });
    }
  };

  const handleDeleteRecord = (battleId: string) => {
    setHistory(deleteBattleRecord(battleId));
    if (debriefRecord?.battle.battle_id === battleId) {
      setDebriefRecord(null);
    }
    const current = auth.currentUser;
    if (current && current.emailVerified) {
      void deleteRemoteBattleRecord(current.uid, battleId).catch(() => {
        setSyncError("Could not delete battle record from cloud.");
      });
    }
  };

  const handleStudyBoss = (boss: BossCard) => {
    setActiveBoss(boss);
    setRubricTab("study");
    setView("rubric");
  };

  const prebuiltBosses = getPrebuiltBosses(language, userGender ?? undefined);
  const combinedWeakSpotBoss = buildCombinedWeakSpotBoss(
    history,
    language,
    userGender ?? undefined
  );
  const gauntletLabel = gauntlet
    ? `Gauntlet ${gauntlet.currentIndex + 1}/${gauntlet.bosses.length}`
    : undefined;

  const navItems: Array<{ id: ViewName; label: string }> = [
    { id: "summon", label: "Summon" },
    { id: "arena", label: "Arena" },
    { id: "rubric", label: "Learn" },
    { id: "history", label: "History" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink transition-colors duration-200">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-8 border-b border-line bg-canvas/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setView("summon")}
          className="whitespace-nowrap shrink-0 font-display text-lg font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          Socratic RPG
        </button>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-ink underline decoration-accent decoration-2 underline-offset-8"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            if (activeBoss && !activeBattle) {
              void handleStartBattle(activeBoss);
            } else {
              setView("summon");
            }
          }}
          className="whitespace-nowrap shrink-0 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
        >
          {activeBoss && !activeBattle ? "Start Battle" : "New Battle"}
        </button>
      </header>

      {/* Mobile compact nav row */}
      <nav
        className="flex items-center gap-4 overflow-x-auto border-b border-line bg-canvas px-4 py-2.5 md:hidden"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`whitespace-nowrap shrink-0 text-xs font-medium ${
                isActive ? "text-accent" : "text-ink-muted"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <main className="flex-1">
        {view === "summon" && (
          <SummonView
            samples={samples}
            language={language}
            onLanguageChange={handleLanguageChange}
            userGender={userGender}
            onUserGenderChange={handleUserGenderChange}
            difficulty={difficulty}
            onDifficultyChange={handleDifficultyChange}
            bilingualTerms={bilingualTerms}
            onBilingualChange={handleBilingualChange}
            coachingStyle={coachingStyle}
            onCoachingStyleChange={handleCoachingStyleChange}
            readingLevel={readingLevel}
            onReadingLevelChange={handleReadingLevelChange}
            voiceId={voiceId}
            onVoiceIdChange={handleVoiceIdChange}
            theme={theme}
            onThemeChange={handleThemeChange}
            activeBoss={activeBoss}
            summoning={summoning}
            tailoring={tailoring}
            error={summonError}
            onSummon={handleSummon}
            onTailorBoss={(boss, gender) => void handleTailorBoss(boss, gender)}
            onStudyBoss={handleStudyBoss}
            onStartBattle={(boss) => void handleStartBattle(boss)}
          />
        )}

        {view === "arena" &&
          (activeBoss && activeBattle ? (
            <BattleArena
              key={activeBattle.battle_id}
              boss={activeBoss}
              initialBattle={activeBattle}
              gauntletLabel={gauntletLabel}
              onExplainUsed={() =>
                setProgress(recordProgressEvent({ type: "explain_used" }))
              }
              onBattleUpdate={(b) => setActiveBattle(b)}
              onFinishBattle={handleFinishBattle}
            />
          ) : (
            <ArenaLobby
              activeBoss={activeBoss}
              prebuiltBosses={prebuiltBosses}
              difficulty={difficulty}
              onDifficultyChange={handleDifficultyChange}
              bilingualTerms={bilingualTerms}
              onBilingualChange={handleBilingualChange}
              coachingStyle={coachingStyle}
              onCoachingStyleChange={handleCoachingStyleChange}
              readingLevel={readingLevel}
              onReadingLevelChange={handleReadingLevelChange}
              voiceId={voiceId}
              onVoiceIdChange={handleVoiceIdChange}
              error={summonError}
              starting={startingBattle}
              onStudyBoss={handleStudyBoss}
              onStartBattle={(boss) => void handleStartBattle(boss)}
              onGoSummon={() => setView("summon")}
            />
          ))}

        {view === "rubric" && (
          <RubricView
            boss={activeBoss}
            userGender={userGender}
            onUserGenderChange={handleUserGenderChange}
            bilingualTerms={bilingualTerms}
            coachingStyle={coachingStyle}
            readingLevel={readingLevel}
            onReadingLevelChange={handleReadingLevelChange}
            onLessonDone={() =>
              setProgress(recordProgressEvent({ type: "lesson_done" }))
            }
            onQuizCompleted={(perfect) =>
              setProgress(recordProgressEvent({ type: "quiz_done", perfect }))
            }
            initialTab={rubricTab}
            tailoring={tailoring}
            error={summonError}
            onTailorBoss={(boss, gender) => void handleTailorBoss(boss, gender)}
            onUpdateBoss={handleUpdateBoss}
            onStartBattle={(boss) => void handleStartBattle(boss)}
            onGoSummon={() => setView("summon")}
          />
        )}

        {view === "history" && (
          <HistoryView
            bosses={savedBosses}
            prebuiltBosses={prebuiltBosses}
            history={history}
            progress={progress}
            learnerName={user?.displayName ?? undefined}
            combinedWeakSpotBoss={combinedWeakSpotBoss}
            onStudyBoss={handleStudyBoss}
            onChallengeBoss={(boss) => {
              setActiveBoss(boss);
              void handleStartBattle(boss);
            }}
            onStartGauntlet={(bosses) => void handleStartGauntlet(bosses)}
            onRematchWeakSpots={handleRematchWeakSpots}
            onViewDebrief={(record) => {
              setGauntlet(null);
              setActiveBoss(record.boss);
              setDebriefRecord(record);
              setView("debrief");
            }}
            onDeleteBoss={handleDeleteBoss}
            onDeleteRecord={handleDeleteRecord}
            onGoSummon={() => setView("summon")}
          />
        )}

        {view === "debrief" && debriefRecord && (
          <DebriefView
            record={debriefRecord}
            gauntlet={gauntlet}
            onNextGauntletBoss={handleNextGauntletBoss}
            onStudyBoss={handleStudyBoss}
            onRematch={() => void startBattleWithBoss(debriefRecord.boss, false)}
            onRematchWeakSpots={handleRematchWeakSpots}
            onNewBoss={() => {
              setGauntlet(null);
              setView("summon");
            }}
          />
        )}
      </main>

      {/* Quiet global footer with persistent Background Theme selector & Cloud Sync */}
      <footer className="border-t border-line bg-canvas px-4 py-4 sm:px-6 lg:px-8 print:hidden">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-xs text-ink-muted">Socratic RPG · The Living Boss Battle</p>
            <button
              type="button"
              onClick={() => setShowDemoModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-elevated"
            >
              <Play className="h-3 w-3 fill-current text-accent" />
              Watch Demo
            </button>
            {authReady && (
              <div className="flex items-center gap-2 border-l border-line pl-4">
                {user ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-xs text-ink">
                      {syncBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                      ) : (
                        <Cloud className="h-3.5 w-3.5 text-success" />
                      )}
                      <span className="max-w-[160px] truncate">
                        {user.displayName || user.email}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="inline-flex items-center gap-1 rounded-md border border-line-strong px-2 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                    >
                      <LogOut className="h-3 w-3" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={() => void handleSignIn()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-elevated disabled:opacity-50"
                  >
                    {syncBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    ) : (
                      <CloudOff className="h-3.5 w-3.5 text-ink-muted" />
                    )}
                    Sync with Google
                  </button>
                )}
                {syncError && <span className="text-[11px] text-danger-ink">{syncError}</span>}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-ink-muted">Background theme</span>
            <ThemePicker value={theme} onChange={handleThemeChange} compact />
          </div>
        </div>
      </footer>

      {showDemoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Socratic RPG Demo Video"
          onClick={() => setShowDemoModal(false)}
        >
          <div
            className="w-full max-w-[920px] rounded-2xl border border-line-strong bg-surface p-4 shadow-2xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Socratic RPG — Live Demo Video
                </h2>
                <p className="text-xs text-ink-muted">
                  1 min 51 sec · 1280×720 HD with narration
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/socratic-rpg-demo.mp4"
                  download="socratic-rpg-demo.mp4"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download MP4
                </a>
                <button
                  type="button"
                  onClick={() => setShowDemoModal(false)}
                  aria-label="Close demo video"
                  className="rounded-lg border border-line-strong p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <video
              controls
              autoPlay
              playsInline
              preload="metadata"
              poster="/socratic-rpg-thumbnail-560x280.png"
              src="/socratic-rpg-demo.mp4"
              className="aspect-video w-full rounded-xl border border-line bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}

