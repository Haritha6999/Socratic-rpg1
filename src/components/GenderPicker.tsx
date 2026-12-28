import React from "react";
import { User, X } from "lucide-react";
import { GENDER_META, type UserGender } from "../../shared/types.ts";

interface GenderPickerProps {
  value: UserGender | null;
  onChange: (gender: UserGender) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const GenderPicker: React.FC<GenderPickerProps> = ({
  value,
  onChange,
  disabled = false,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Player gender"
      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1"
    >
      {(["male", "female"] as UserGender[]).map((gender) => {
        const selected = value === gender;
        return (
          <button
            key={gender}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onChange(gender)}
            className={`whitespace-nowrap rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              compact ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-xs"
            } ${
              selected
                ? "bg-elevated text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {GENDER_META[gender].label}
          </button>
        );
      })}
    </div>
  );
};

interface GenderPromptModalProps {
  open: boolean;
  title?: string;
  description?: string;
  busy?: boolean;
  onSelect: (gender: UserGender) => void;
  onClose: () => void;
}

export const GenderPromptModal: React.FC<GenderPromptModalProps> = ({
  open,
  title = "Select your profile",
  description = "Choose Male or Female so your Boss persona, pronouns, opening riddle, and grading rubric are generated accordingly.",
  busy = false,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gender-prompt-title"
    >
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-accent">
              <User className="h-4 w-4" />
            </div>
            <h2
              id="gender-prompt-title"
              className="font-display text-xl font-semibold text-ink"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{description}</p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {(["male", "female"] as UserGender[]).map((gender) => (
            <button
              key={gender}
              type="button"
              disabled={busy}
              onClick={() => onSelect(gender)}
              className="flex flex-col items-center justify-center rounded-lg border border-line-strong bg-canvas px-4 py-4 text-center transition-colors hover:border-accent hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="font-display text-lg font-semibold text-ink">
                {GENDER_META[gender].label}
              </span>
              <span className="mt-1 text-xs text-ink-muted">
                Generate for {GENDER_META[gender].label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
