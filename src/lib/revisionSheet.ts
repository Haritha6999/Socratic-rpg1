import {
  DIFFICULTY_META,
  GENDER_META,
  LANGUAGE_META,
  type SavedBattleRecord,
} from "../../shared/types.ts";

export function buildRevisionMarkdown(record: SavedBattleRecord): string {
  const { battle, boss, mastery_percent, weak_concepts } = record;
  const dateLabel = new Date(battle.ended_at || battle.started_at).toLocaleString();
  const modeLabel =
    battle.difficulty && battle.difficulty in DIFFICULTY_META
      ? DIFFICULTY_META[battle.difficulty].label
      : "Standard";

  const outcomeLabel =
    battle.status === "victory"
      ? "Victory"
      : battle.status === "defeat"
      ? "Defeat"
      : "Ended Early";

  const lines: string[] = [
    `# Socratic RPG Revision Sheet: ${boss.boss_name}`,
    "",
    `- **Topic:** ${boss.source_title}`,
    `- **Boss:** ${boss.boss_name} — ${boss.boss_title}`,
    `- **Outcome:** ${outcomeLabel} (${mastery_percent}% mastery)`,
    `- **Shield Remaining:** ${battle.student_hp} / ${battle.student_max_hp}`,
    `- **Mode:** ${modeLabel}`,
    `- **Language:** ${LANGUAGE_META[boss.language].label}${
      battle.bilingual_terms && boss.language !== "en" ? " (with English exam terms)" : ""
    }`,
    ...(boss.user_gender ? [`- **Player Profile:** ${GENDER_META[boss.user_gender].label}`] : []),
    `- **Date:** ${dateLabel}`,
    "",
    "---",
    "",
    "## Opening Challenge",
    `> "${boss.opening_riddle}"`,
    "",
    "## Concept Rubric Breakdown",
    "",
  ];

  boss.rubric_concepts.forEach((concept, idx) => {
    const mastery = battle.concepts_mastered[concept.concept_id];
    const dealt = mastery?.damage_dealt ?? 0;
    const status = dealt >= concept.max_damage ? "Mastered" : "Needs Review";
    const sketchTag = mastery?.verified_by_sketch ? " · Sketch Verified" : "";

    lines.push(
      `### ${idx + 1}. ${concept.title} (${dealt}/${concept.max_damage} HP — ${status}${sketchTag})`,
      ""
    );
    if (mastery?.feedback) {
      lines.push(`**Latest feedback:** ${mastery.feedback}`, "");
    }
    lines.push("**Key reasoning points:**");
    for (const point of concept.key_points) {
      lines.push(`- ${point}`);
    }
    lines.push(
      "",
      `**Trap to avoid:** ${concept.misconception_trap}`,
      `**Practice diagram:** ${concept.expected_diagram_hint}`,
      ""
    );
  });

  if (weak_concepts.length > 0) {
    lines.push("---", "", "## Priority Revision Checklist", "");
    for (const title of weak_concepts) {
      lines.push(`- [ ] Re-explain **${title}** aloud without looking at notes`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "revision-sheet"
  );
}

export function downloadRevisionSheet(record: SavedBattleRecord): void {
  const markdown = buildRevisionMarkdown(record);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `socratic-rpg-${makeSlug(record.boss.source_title)}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
