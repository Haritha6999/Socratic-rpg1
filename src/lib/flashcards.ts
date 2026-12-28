import type { BossCard } from "../../shared/types.ts";

function csvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "flashcards"
  );
}

/**
 * Generates an Anki / Quizlet-ready RFC-4180 CSV flashcard deck from a Boss rubric.
 * Columns: Front, Back, Tags
 */
export function buildFlashcardsCsv(boss: BossCard): string {
  const rows: string[] = ["Front,Back,Tags"];
  const topicTag = makeSlug(boss.source_title);

  for (const concept of boss.rubric_concepts) {
    const keyPointsText = concept.key_points.map((p) => `• ${p}`).join("\n");
    const coreFront = `${boss.source_title} — Explain: ${concept.title}`;
    const coreBack = `${keyPointsText}\n\nSketch hint: ${concept.expected_diagram_hint}`;
    rows.push([csvCell(coreFront), csvCell(coreBack), csvCell(`socratic-rpg ${topicTag}`)].join(","));

    const trapFront = `Common trap (${concept.title}): What flaw should you avoid?`;
    const trapBack = `Avoid: ${concept.misconception_trap}\n\nCorrect focus: ${
      concept.key_points[0] || concept.title
    }`;
    rows.push(
      [csvCell(trapFront), csvCell(trapBack), csvCell(`socratic-rpg ${topicTag} trap`)].join(",")
    );
  }

  return rows.join("\r\n");
}

export function downloadFlashcardsCsv(boss: BossCard): void {
  const csv = buildFlashcardsCsv(boss);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `socratic-rpg-flashcards-${makeSlug(boss.source_title)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
