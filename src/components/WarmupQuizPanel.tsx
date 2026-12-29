import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Play, RefreshCw, Sparkles, XCircle } from "lucide-react";
import {
  READING_LEVEL_META,
  type BossCard,
  type ReadingLevel,
  type WarmupQuiz,
} from "../../shared/types.ts";

interface WarmupQuizPanelProps {
  boss: BossCard;
  readingLevel: ReadingLevel;
  bilingualTerms: boolean;
  onQuizCompleted: (perfect: boolean) => void;
  onStartBattle: (boss: BossCard) => void;
}

export const WarmupQuizPanel: React.FC<WarmupQuizPanelProps> = ({
  boss,
  readingLevel,
  bilingualTerms,
  onQuizCompleted,
  onStartBattle,
}) => {
  const [quiz, setQuiz] = useState<WarmupQuiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [xpAwarded, setXpAwarded] = useState(false);

  const loadQuiz = async () => {
    setError(null);
    setLoading(true);
    setAnswers({});
    setXpAwarded(false);
    try {
      const res = await fetch("/api/bosses/warmup-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boss,
          readingLevel,
          bilingualTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load warm-up quiz.");
      }
      setQuiz(data.quiz as WarmupQuiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load warm-up quiz.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boss.boss_id, boss.language, readingLevel, bilingualTerms]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (answers[questionId] !== undefined || !quiz) return;
    const nextAnswers = { ...answers, [questionId]: optionIdx };
    setAnswers(nextAnswers);

    if (!xpAwarded && Object.keys(nextAnswers).length === quiz.questions.length) {
      const correctCount = quiz.questions.filter(
        (q) => nextAnswers[q.id] === q.correct_index
      ).length;
      setXpAwarded(true);
      onQuizCompleted(correctCount === quiz.questions.length);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-14 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-accent" />
        <p className="mt-4 font-display text-lg font-semibold text-ink">
          Building your 3-question warm-up...
        </p>
        <p className="mt-1 text-sm text-ink-muted">
          Level: {READING_LEVEL_META[readingLevel].label} · No pressure, just practice!
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-danger/40 bg-danger/10 p-6 text-center">
        <p className="text-sm font-medium text-danger-ink">{error}</p>
        <button
          type="button"
          onClick={() => void loadQuiz()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </button>
      </div>
    );
  }

  if (!quiz) return null;

  const answeredCount = Object.keys(answers).length;
  const allDone = answeredCount === quiz.questions.length;
  const correctCount = quiz.questions.filter((q) => answers[q.id] === q.correct_index).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            Quick Warm-Up Quiz · {READING_LEVEL_META[readingLevel].label}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Tap an answer for each question to check your understanding before battle.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadQuiz()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
        >
          <RefreshCw className="h-3 w-3" />
          New Questions
        </button>
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => {
          const picked = answers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === q.correct_index;

          return (
            <div key={q.id} className="rounded-xl border border-line bg-surface p-5">
              <p className="font-mono text-[11px] font-medium text-accent">
                Question {idx + 1} of {quiz.questions.length}
              </p>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-ink">
                {q.question}
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const chosenThis = picked === optIdx;
                  const rightChoice = optIdx === q.correct_index;

                  let btnClass =
                    "border-line bg-canvas text-ink hover:border-accent/50 hover:bg-elevated";
                  if (isAnswered) {
                    if (rightChoice) {
                      btnClass = "border-success/60 bg-success/15 text-ink";
                    } else if (chosenThis) {
                      btnClass = "border-danger/60 bg-danger/15 text-ink";
                    } else {
                      btnClass = "border-line bg-canvas/50 text-ink-muted opacity-70";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-left text-sm transition-colors disabled:cursor-default ${btnClass}`}
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/25 font-mono text-[11px] font-semibold">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="flex-1 leading-snug">{opt}</span>
                      {isAnswered && rightChoice && (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      )}
                      {isAnswered && chosenThis && !rightChoice && (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
                    isCorrect
                      ? "border-success/35 bg-success/10 text-ink"
                      : "border-accent/35 bg-surface-alt text-ink"
                  }`}
                >
                  <p className="font-semibold">
                    {isCorrect ? "Nice job!" : "Good try! Here's why:"}
                  </p>
                  <p className="mt-0.5 text-ink-muted">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent/45 bg-surface p-5">
          <div>
            <p className="font-display text-xl font-semibold text-ink">
              Warm-up complete: {correctCount} / {quiz.questions.length} right!
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              {correctCount === quiz.questions.length
                ? "Perfect score! +40 XP earned and you're totally ready to battle."
                : "Great practice! +25 XP earned. Try one more round or jump into battle."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadQuiz()}
              className="rounded-lg border border-line-strong bg-canvas px-4 py-2 text-xs font-medium text-ink hover:bg-elevated"
            >
              Try Another Quiz
            </button>
            <button
              type="button"
              onClick={() => onStartBattle(boss)}
              className="inline-flex items-center gap-2 rounded-lg bg-danger px-5 py-2 text-xs font-semibold text-white hover:bg-danger-hover"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Ready for Battle
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
