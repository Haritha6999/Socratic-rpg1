import React from "react";
import { THEME_OPTIONS, type ThemeId } from "../lib/theme.ts";

interface ThemePickerProps {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
  compact?: boolean;
}

export const ThemePicker: React.FC<ThemePickerProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-lg border border-line bg-surface p-1`}
      role="group"
      aria-label="Background theme"
    >
      {THEME_OPTIONS.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            title={`${option.label} background theme`}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md transition-colors ${
              compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-1.5 text-xs"
            } font-medium ${
              active
                ? "bg-elevated text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0 rounded-full border border-ink/20"
              style={{
                background: `linear-gradient(135deg, ${option.swatchBg} 55%, ${option.swatchAccent} 55%)`,
              }}
            />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};
