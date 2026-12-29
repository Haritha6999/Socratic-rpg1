import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Flag,
  GraduationCap,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  PenTool,
  Send,
  Timer,
  Volume2,
} from "lucide-react";
import {
  ARENA_BACKDROP_URL,
  DIFFICULTY_META,
  LANGUAGE_META,
  type BattleState,
  type BossCard,
  type ConceptLesson,
  type DifficultyMode,
  type SketchFeedback,
  type TranscriptMessage,
} from "../../shared/types.ts";
import {
  PcmPlayer,
  downsampleTo16k,
  floatTo16BitPCMBase64,
} from "../lib/audio.ts";
import { BossPortrait } from "./BossPortrait.tsx";
import { SketchModal } from "./SketchModal.tsx";
import { ConceptLessonCard } from "./StudyGuidePanel.tsx";

interface BattleArenaProps {
  boss: BossCard;
  initialBattle: BattleState;
  gauntletLabel?: string;
  onExplainUsed?: () => void;
  onBattleUpdate: (battle: BattleState) => void;
  onFinishBattle: (finalBattle: BattleState) => void;
}

function makeMsgId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  boss,
  initialBattle,
  gauntletLabel,
  onExplainUsed,
  onBattleUpdate,
  onFinishBattle,
}) => {
  const difficulty: DifficultyMode =
    initialBattle.difficulty && initialBattle.difficulty in DIFFICULTY_META
      ? initialBattle.difficulty
      : "standard";
  const diffCfg = DIFFICULTY_META[difficulty];

  const [battle, setBattle] = useState<BattleState>(initialBattle);
  const [bilingualTerms, setBilingualTerms] = useState<boolean>(
    Boolean(initialBattle.bilingual_terms)
  );
  const [messages, setMessages] = useState<TranscriptMessage[]>([
    {
      id: makeMsgId(),
      role: "boss",
      text: boss.opening_riddle,
      ts: new Date().toISOString(),
    },
  ]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sketchOpen, setSketchOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(diffCfg.battleSeconds);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(diffCfg.turnTimerSeconds);

  // Live voice state
  const [voiceConnected, setVoiceConnected] = useState(false);
  const [voiceConnecting, setVoiceConnecting] = useState(false);
  const [micActive, setMicActive] = useState(false);

  // Combat feedback animations
  const [animState, setAnimState] = useState<"idle" | "hit" | "attack">("idle");
  const [floatingDelta, setFloatingDelta] = useState<{
    id: string;
    text: string;
    kind: "damage" | "counter";
  } | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  // Refs to avoid stale closures in audio/ws callbacks
  const battleRef = useRef<BattleState>(initialBattle);
  const bossRef = useRef<BossCard>(boss);
  const wsRef = useRef<WebSocket | null>(null);
  const micActiveRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<PcmPlayer | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const activeAnimTimer = useRef<number | null>(null);

  useEffect(() => {
    battleRef.current = battle;
  }, [battle]);

  useEffect(() => {
    bossRef.current = boss;
  }, [boss]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  // Battle & optional per-turn oral-exam countdown timers
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (battleRef.current.status !== "active") return;
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      if (diffCfg.turnTimerSeconds > 0) {
        setTurnSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [diffCfg.turnTimerSeconds]);

  // Cleanup live voice resources on unmount
  useEffect(() => {
    return () => {
      stopVoiceSession();
      if (activeAnimTimer.current) window.clearTimeout(activeAnimTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerCombatVisual = (kind: "damage" | "counter", amount: number) => {
    if (activeAnimTimer.current) window.clearTimeout(activeAnimTimer.current);
    setAnimState(kind === "damage" ? "hit" : "attack");
    setFloatingDelta({
      id: makeMsgId(),
      text: kind === "damage" ? `-${amount} Boss HP` : `-${amount} Shield`,
      kind,
    });
    activeAnimTimer.current = window.setTimeout(() => {
      setAnimState("idle");
      setFloatingDelta(null);
    }, 1100);
  };

  const applyBattleState = (next: BattleState) => {
    setBattle(next);
    battleRef.current = next;
    onBattleUpdate(next);
  };

  const appendMessage = (
    role: TranscriptMessage["role"],
    text: string,
    options?: {
      mergeIfSameRole?: boolean;
      sketchAttached?: boolean;
      sketchPreviewDataUrl?: string;
      sketchFeedback?: SketchFeedback;
      lesson?: ConceptLesson;
    }
  ) => {
    setMessages((prev) => {
      if (
        options?.mergeIfSameRole &&
        prev.length > 0 &&
        prev[prev.length - 1].role === role &&
        !prev[prev.length - 1].sketchAttached &&
        !prev[prev.length - 1].sketchFeedback &&
        !prev[prev.length - 1].lesson
      ) {
        const copy = prev.slice();
        copy[copy.length - 1] = {
          ...copy[copy.length - 1],
          text: copy[copy.length - 1].text + text,
        };
        return copy;
      }
      return [
        ...prev,
        {
          id: makeMsgId(),
          role,
          text,
          ts: new Date().toISOString(),
          sketchAttached: options?.sketchAttached,
          sketchPreviewDataUrl: options?.sketchPreviewDataUrl,
          sketchFeedback: options?.sketchFeedback,
          lesson: options?.lesson,
        },
      ];
    });
  };

  const stopMic = () => {
    micActiveRef.current = false;
    setMicActive(false);
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "audio_end" }));
    }
  };

  const stopVoiceSession = () => {
    stopMic();
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "end" }));
        }
        wsRef.current.close();
      } catch {
        // ignore close error
      }
      wsRef.current = null;
    }
    setVoiceConnected(false);
    setVoiceConnecting(false);
  };

  const startMicCapture = async (ws: WebSocket) => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    micStreamRef.current = stream;

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    audioCtxRef.current = inputCtx;
    if (inputCtx.state === "suspended") await inputCtx.resume();

    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    source.connect(processor);
    processor.connect(inputCtx.destination);
    micActiveRef.current = true;
    setMicActive(true);

    processor.onaudioprocess = (event) => {
      if (!micActiveRef.current) return;
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      const raw = event.inputBuffer.getChannelData(0);
      const pcm16k = downsampleTo16k(raw, inputCtx.sampleRate);
      const base64 = floatTo16BitPCMBase64(pcm16k);
      ws.send(JSON.stringify({ type: "audio", data: base64 }));
    };
  };

  const handleToggleVoice = async () => {
    setError(null);
    if (voiceConnected) {
      if (micActive) {
        stopMic();
      } else if (wsRef.current) {
        try {
          await startMicCapture(wsRef.current);
        } catch {
          setError("Microphone permission denied. You can still type or submit sketches.");
        }
      }
      return;
    }

    setVoiceConnecting(true);
    try {
      playerRef.current = new PcmPlayer();
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${window.location.host}/ws/live-battle`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "init",
            battleId: battleRef.current.battle_id,
            battle: battleRef.current,
            boss: bossRef.current,
          })
        );
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data as string);
        if (msg.type === "ready") {
          setVoiceConnected(true);
          setVoiceConnecting(false);
          try {
            await startMicCapture(ws);
          } catch {
            setError("Connected to voice battle, but microphone access was blocked.");
          }
        } else if (msg.type === "audio" && msg.data) {
          playerRef.current?.enqueue(msg.data);
        } else if (msg.type === "interrupted") {
          playerRef.current?.flush();
        } else if (msg.type === "transcript" && msg.text) {
          appendMessage(msg.role === "student" ? "student" : "boss", msg.text, {
            mergeIfSameRole: true,
          });
        } else if (msg.type === "combat_event" && msg.event) {
          if (msg.event.type === "counter_attack") {
            triggerCombatVisual("counter", msg.event.amount);
          } else {
            triggerCombatVisual("damage", msg.event.amount);
          }
        } else if (msg.type === "battle_state" && msg.battle) {
          applyBattleState(msg.battle as BattleState);
        } else if (msg.type === "battle_ended" && msg.battle) {
          applyBattleState(msg.battle as BattleState);
          stopVoiceSession();
          onFinishBattle(msg.battle as BattleState);
        } else if (msg.type === "error") {
          setError(msg.message || "Live voice encountered an error. Use text & sketch below.");
          setVoiceConnecting(false);
        } else if (msg.type === "closed") {
          setVoiceConnected(false);
          setVoiceConnecting(false);
          stopMic();
        }
      };

      ws.onerror = () => {
        setError("Could not start live voice session. Use text and sketch turns below.");
        stopVoiceSession();
      };

      ws.onclose = () => {
        setVoiceConnected(false);
        setVoiceConnecting(false);
        stopMic();
      };
    } catch {
      setError("Live voice unavailable in this browser. Continue using text and sketches.");
      setVoiceConnecting(false);
    }
  };

  const sendTurn = async (opts: {
    message?: string;
    sketchJpegBase64?: string;
    requestHint?: boolean;
  }) => {
    setError(null);
    if (battle.status !== "active") return;

    // If Live voice WS is active and sending a sketch, route directly to Gemini Live
    if (voiceConnected && wsRef.current?.readyState === WebSocket.OPEN && opts.sketchJpegBase64) {
      wsRef.current.send(JSON.stringify({ type: "sketch", data: opts.sketchJpegBase64 }));
      appendMessage("student", "Submitted a diagram sketch for visual verification.", {
        sketchAttached: true,
        sketchPreviewDataUrl: `data:image/jpeg;base64,${opts.sketchJpegBase64}`,
      });
      return;
    }

    if (voiceConnected && wsRef.current?.readyState === WebSocket.OPEN && opts.message) {
      wsRef.current.send(JSON.stringify({ type: "text", text: opts.message }));
      appendMessage("student", opts.message);
      setDraft("");
      return;
    }

    if (opts.message) {
      appendMessage("student", opts.message);
    } else if (opts.sketchJpegBase64) {
      appendMessage("student", "Submitted a diagram sketch for verification.", {
        sketchAttached: true,
        sketchPreviewDataUrl: `data:image/jpeg;base64,${opts.sketchJpegBase64}`,
      });
    } else if (opts.requestHint) {
      appendMessage("student", "Asked for a hint.");
    }

    if (diffCfg.turnTimerSeconds > 0) {
      setTurnSecondsLeft(diffCfg.turnTimerSeconds);
    }

    setSending(true);
    try {
      const res = await fetch("/api/battles/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          battleId: battle.battle_id,
          battle,
          boss,
          message: opts.message || "",
          sketchJpegBase64: opts.sketchJpegBase64 || "",
          requestHint: Boolean(opts.requestHint),
          bilingualTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not process turn.");

      const nextBattle = data.battle as BattleState;
      applyBattleState(nextBattle);

      if (Array.isArray(data.events) && data.events.length > 0) {
        const lastEvt = data.events[data.events.length - 1];
        if (lastEvt.type === "counter_attack") {
          triggerCombatVisual("counter", lastEvt.amount);
        } else {
          triggerCombatVisual("damage", lastEvt.amount);
        }
      }

      const sketchFeedback =
        data.sketch_feedback && typeof data.sketch_feedback === "object"
          ? (data.sketch_feedback as SketchFeedback)
          : undefined;

      if (data.reply) {
        appendMessage("boss", data.reply, { sketchFeedback });
      } else if (sketchFeedback) {
        appendMessage("boss", "Checked your drawing!", { sketchFeedback });
      }

      if (nextBattle.status === "victory" || nextBattle.status === "defeat") {
        window.setTimeout(() => {
          stopVoiceSession();
          onFinishBattle(nextBattle);
        }, 1800);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Turn failed. Please retry.");
    } finally {
      setSending(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending) return;
    setDraft("");
    void sendTurn({ message: cleaned });
  };

  const handleExplainConcept = async () => {
    setError(null);
    const target = boss.rubric_concepts.find(
      (c) => (battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) < c.max_damage
    ) ?? boss.rubric_concepts[0];
    if (!target || explaining) return;

    setExplaining(true);
    try {
      const res = await fetch("/api/battles/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boss,
          battle,
          conceptId: target.concept_id,
          bilingualTerms,
          readingLevel: battle.reading_level || "kids",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load explanation.");
      }
      const lesson = data.lesson as ConceptLesson;
      onExplainUsed?.();
      appendMessage(
        "system",
        `Study break (no shield lost): Read the explanation below, then try explaining it in your own words to attack ${boss.boss_name}.`,
        { lesson }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load explanation.");
    } finally {
      setExplaining(false);
    }
  };

  const handleEndBattle = async () => {
    stopVoiceSession();
    try {
      const res = await fetch("/api/battles/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ battleId: battle.battle_id }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.battle) {
          onFinishBattle(data.battle as BattleState);
          return;
        }
      }
    } catch {
      // fall through to local snapshot
    }
    const ended: BattleState = {
      ...battle,
      status: battle.status === "active" ? "aborted" : battle.status,
      ended_at: new Date().toISOString(),
    };
    onFinishBattle(ended);
  };

  const bossPct = Math.max(0, Math.round((battle.boss_hp / Math.max(1, battle.boss_max_hp)) * 100));
  const studentPct = Math.max(
    0,
    Math.round((battle.student_hp / Math.max(1, battle.student_max_hp)) * 100)
  );
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const nextConceptHint = boss.rubric_concepts.find(
    (c) => (battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) < c.max_damage
  )?.expected_diagram_hint;

  const hintsUsed = battle.hints_used ?? 0;
  const hintsRemaining = Math.max(0, diffCfg.hintsAllowed - hintsUsed);
  const unlimitedHints = diffCfg.hintsAllowed >= 50;

  return (
    <div className="relative min-h-[calc(100vh-65px)]">
      {/* Theme-aware subtle architectural backdrop */}
      {!backdropFailed && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={ARENA_BACKDROP_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="h-full w-full object-cover"
            style={{ opacity: "var(--arena-backdrop-opacity)" }}
          />
          <div className="arena-backdrop-scrim absolute inset-0" />
        </div>
      )}

      <div className="relative mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            {gauntletLabel && (
              <>
                <span className="font-mono text-xs font-semibold text-accent">
                  {gauntletLabel}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-medium text-ink">{boss.source_title}</span>
            <span aria-hidden="true">·</span>
            <span>{LANGUAGE_META[boss.language].label}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                difficulty === "viva" ? "font-medium text-danger" : "font-medium text-ink"
              }
            >
              {diffCfg.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {mins}:{secs} remaining
            </span>
            {diffCfg.turnTimerSeconds > 0 && battle.status === "active" && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                    turnSecondsLeft <= 10 ? "font-semibold text-danger" : "text-accent"
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {turnSecondsLeft === 0 ? "Answer now" : `${turnSecondsLeft}s turn`}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={bilingualTerms}
              onClick={() => {
                const next = !bilingualTerms;
                setBilingualTerms(next);
                applyBattleState({ ...battle, bilingual_terms: next });
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                bilingualTerms
                  ? "border-accent/50 bg-accent/15 text-ink"
                  : "border-line-strong bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-accent" />
              Bilingual terms: {bilingualTerms ? "On" : "Off"}
            </button>

            {confirmLeave ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-danger/45 bg-danger/10 px-2.5 py-1.5 text-xs">
                <span className="font-medium text-ink">No answers yet. Leave?</span>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  className="rounded-md border border-line-strong bg-surface px-2 py-1 font-medium text-ink hover:bg-elevated"
                >
                  Stay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLeave(false);
                    void handleEndBattle();
                  }}
                  className="rounded-md bg-danger px-2 py-1 font-semibold text-white hover:bg-danger-hover"
                >
                  Leave
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (battle.turns_count === 0 && battle.status === "active") {
                    setConfirmLeave(true);
                  } else {
                    void handleEndBattle();
                  }
                }}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                <Flag className="h-3.5 w-3.5" />
                End Battle
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <BossPortrait
              artKey={boss.art_key}
              userGender={boss.user_gender}
              bossName={boss.boss_name}
              bossTitle={boss.boss_title}
              hp={battle.boss_hp}
              maxHp={battle.boss_max_hp}
              animState={animState}
              floatingDelta={floatingDelta}
            />

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface/95 p-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-ink">Boss HP</span>
                  <span className="font-mono text-danger tabular-nums">
                    {battle.boss_hp} / {battle.boss_max_hp} ({bossPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full origin-left bg-danger transition-transform duration-300"
                    style={{ transform: `scaleX(${bossPct / 100})` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-ink">Student Shield</span>
                  <span className="font-mono text-success tabular-nums">
                    {battle.student_hp} / {battle.student_max_hp} ({studentPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full origin-left bg-success transition-transform duration-300"
                    style={{ transform: `scaleX(${studentPct / 100})` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={voiceConnecting || battle.status !== "active"}
                onClick={handleToggleVoice}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
                  voiceConnected && micActive
                    ? "bg-danger text-white hover:bg-danger-hover"
                    : "bg-accent text-accent-ink hover:bg-accent-hover"
                }`}
              >
                {voiceConnecting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Connecting Voice...
                  </>
                ) : voiceConnected && micActive ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    Mute Mic
                  </>
                ) : voiceConnected ? (
                  <>
                    <Mic className="h-4 w-4" />
                    Resume Mic
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" />
                    Start Live Voice
                  </>
                )}
              </button>

              {voiceConnected && (
                <button
                  type="button"
                  onClick={stopVoiceSession}
                  className="whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-muted hover:bg-elevated hover:text-ink"
                >
                  Disconnect Voice
                </button>
              )}

              <button
                type="button"
                disabled={battle.status !== "active"}
                onClick={() => setSketchOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface-alt px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-elevated disabled:opacity-45"
              >
                <PenTool className="h-4 w-4 text-accent" />
                Show Sketch
              </button>

              <button
                type="button"
                disabled={
                  sending ||
                  battle.status !== "active" ||
                  (!unlimitedHints && hintsRemaining <= 0)
                }
                onClick={() => void sendTurn({ requestHint: true })}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-45"
              >
                <HelpCircle className="h-4 w-4" />
                {unlimitedHints
                  ? "Ask for Hint"
                  : hintsRemaining > 0
                  ? `Ask for Hint (${hintsRemaining} left)`
                  : "No Hints Left"}
              </button>

              <button
                type="button"
                disabled={explaining || battle.status !== "active"}
                onClick={() => void handleExplainConcept()}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-accent/45 bg-accent/10 px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-accent/20 disabled:opacity-45"
              >
                {explaining ? (
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                ) : (
                  <GraduationCap className="h-4 w-4 text-accent" />
                )}
                {explaining ? "Explaining..." : "Explain This"}
              </button>
            </div>

            {voiceConnected && (
              <p className="text-xs text-success">
                Live voice session active · Speak naturally to interrupt the Boss at any time.
              </p>
            )}

            <div className="rounded-xl border border-line bg-surface/95 p-4">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="font-display text-base font-semibold text-ink">
                  Rubric Checkpoints
                </h3>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {boss.rubric_concepts.filter(
                    (c) =>
                      (battle.concepts_mastered[c.concept_id]?.damage_dealt ?? 0) >= c.max_damage
                  ).length}{" "}
                  / {boss.rubric_concepts.length} cleared
                </span>
              </div>
              <div className="divide-y divide-line">
                {boss.rubric_concepts.map((concept) => {
                  const mastery = battle.concepts_mastered[concept.concept_id];
                  const dealt = mastery?.damage_dealt ?? 0;
                  const done = dealt >= concept.max_damage;
                  return (
                    <div
                      key={concept.concept_id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            done ? "text-success" : "text-ink-muted/35"
                          }`}
                        />
                        <span
                          className={`truncate ${
                            done ? "text-ink-muted line-through" : "text-ink"
                          }`}
                        >
                          {concept.title}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
                        {dealt}/{concept.max_damage}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex h-full flex-col gap-5 lg:col-span-6">
            <div className="flex flex-1 flex-col rounded-xl border border-line bg-surface/95 p-4 sm:p-5">
              <div className="mb-3 flex items-baseline justify-between border-b border-line pb-3">
                <h2 className="font-display text-lg font-semibold text-ink">Live Dialogue</h2>
                <span className="text-xs text-ink-muted">
                  {voiceConnected ? "Voice + text synced" : "Turn-based grading"}
                </span>
              </div>

              <div className="arena-scroll flex max-h-[380px] min-h-[280px] flex-1 flex-col gap-3 overflow-y-auto pr-1">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "boss"
                        ? "border-line bg-surface-alt text-ink"
                        : "border-accent/35 bg-accent/10 text-ink"
                    }`}
                  >
                    <p
                      className={`mb-1 text-xs font-medium ${
                        msg.role === "boss"
                          ? "text-accent"
                          : msg.role === "system"
                          ? "text-accent"
                          : "text-success"
                      }`}
                    >
                      {msg.role === "boss"
                        ? boss.boss_name
                        : msg.role === "system"
                        ? "Study Tutor"
                        : "You"}
                      {msg.sketchAttached ? " · Diagram attached" : ""}
                    </p>
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {msg.lesson && (
                      <div className="mt-3">
                        <ConceptLessonCard
                          lesson={msg.lesson}
                          boss={boss}
                          coachingStyle={battle.coaching_style || "rival"}
                          readingLevel={battle.reading_level || "kids"}
                          compact
                        />
                      </div>
                    )}

                    {msg.sketchPreviewDataUrl && (
                      <div className="mt-2.5 overflow-hidden rounded-lg border border-line bg-canvas p-1.5">
                        <img
                          src={msg.sketchPreviewDataUrl}
                          alt="Submitted diagram sketch"
                          className="max-h-36 w-auto rounded object-contain"
                        />
                      </div>
                    )}

                    {msg.sketchFeedback && (
                      <div className="mt-3 rounded-lg border border-line-strong bg-canvas p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-ink">Sketch annotation</span>
                          <span
                            className={`font-mono text-[11px] font-semibold uppercase ${
                              msg.sketchFeedback.status === "correct"
                                ? "text-success"
                                : msg.sketchFeedback.status === "partial"
                                ? "text-accent"
                                : "text-danger"
                            }`}
                          >
                            {msg.sketchFeedback.status}
                          </span>
                        </div>

                        {msg.sketchFeedback.labels_found.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <p className="text-[11px] font-medium text-ink-muted">Labels found</p>
                            <ul className="space-y-1">
                              {msg.sketchFeedback.labels_found.map((item, i) => (
                                <li key={i} className="flex items-start gap-1.5 text-success">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {msg.sketchFeedback.missing_or_wrong.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <p className="text-[11px] font-medium text-ink-muted">
                              Missing or needs correction
                            </p>
                            <ul className="space-y-1">
                              {msg.sketchFeedback.missing_or_wrong.map((item, i) => (
                                <li key={i} className="flex items-start gap-1.5 text-danger-ink">
                                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {msg.sketchFeedback.next_step && (
                          <p className="mt-2 border-t border-line pt-2 text-ink-muted">
                            <span className="font-medium text-ink">Next step: </span>
                            {msg.sketchFeedback.next_step}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {sending && (
                  <div className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-4 py-3 text-xs text-ink-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    Checking your answer...
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>

              {error && (
                <p className="mt-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger-ink">
                  {error}
                </p>
              )}

              <form onSubmit={handleTextSubmit} className="mt-4 flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={sending || battle.status !== "active"}
                  placeholder="Explain the idea in your own words..."
                  className="flex-1 rounded-lg border border-line-strong bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || battle.status !== "active"}
                  aria-label="Send explanation"
                  className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-line bg-surface/95 p-4">
              <h3 className="mb-2.5 font-display text-base font-semibold text-ink">
                Combat Log
              </h3>
              <div className="arena-scroll max-h-[170px] space-y-2 overflow-y-auto pr-1">
                {battle.combat_log
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-baseline justify-between gap-3 border-b border-line pb-2 text-xs last:border-b-0 last:pb-0"
                    >
                      <p className="text-ink-muted">
                        {entry.concept_title && (
                          <span className="font-medium text-ink">
                            {entry.concept_title}:{" "}
                          </span>
                        )}
                        {entry.summary}
                      </p>
                      {entry.delta_hp !== 0 && (
                        <span
                          className={`shrink-0 font-mono font-medium tabular-nums ${
                            entry.actor === "student" ? "text-success" : "text-danger"
                          }`}
                        >
                          {entry.delta_hp} HP
                        </span>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SketchModal
        open={sketchOpen}
        diagramHint={nextConceptHint}
        onClose={() => setSketchOpen(false)}
        onSendSketch={(jpegBase64) => {
          void sendTurn({ sketchJpegBase64: jpegBase64 });
        }}
      />
    </div>
  );
};
