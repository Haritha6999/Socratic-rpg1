import type { LanguageCode, ReadingLevel } from "../../shared/types.ts";

const LOCALE_MAP: Record<LanguageCode, string[]> = {
  en: ["en-IN", "en-US", "en-GB", "en"],
  hi: ["hi-IN", "hi"],
  te: ["te-IN", "te"],
};

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech cancel errors
  }
}

export function speakLessonText(
  text: string,
  language: LanguageCode,
  readingLevel: ReadingLevel,
  callbacks?: {
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSupported()) {
    callbacks?.onError?.();
    return false;
  }

  stopSpeaking();
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) {
    callbacks?.onEnd?.();
    return false;
  }

  try {
    const utterance = new SpeechSynthesisUtterance(clean);
    const prefs = LOCALE_MAP[language] || ["en-US"];
    utterance.lang = prefs[0];
    utterance.rate = readingLevel === "kids" ? 0.92 : readingLevel === "school" ? 0.97 : 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      let chosen = null;
      for (const prefix of prefs) {
        chosen = voices.find((v) => v.lang.toLowerCase().startsWith(prefix.toLowerCase()));
        if (chosen) break;
      }
      if (chosen) {
        utterance.voice = chosen;
      }
    }

    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}
