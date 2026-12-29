import type { BossCard, StudyGuide } from "../../shared/types.ts";

function makeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "study-guide"
  );
}

export function buildStudyGuideMarkdown(boss: BossCard, guide: StudyGuide): string {
  const lines: string[] = [
    `# ${boss.source_title} — Study Guide`,
    ``,
    `> Guided by **${boss.boss_name}** (${boss.boss_title})`,
    ``,
    `## Big Picture`,
    guide.overview,
    ``,
    `---`,
    ``,
  ];

  guide.lessons.forEach((lesson, idx) => {
    lines.push(`## Lesson ${idx + 1}: ${lesson.title}`);
    lines.push(``);
    if (lesson.character_narration) {
      lines.push(`> *${boss.boss_name}:* "${lesson.character_narration}"`);
      lines.push(``);
    }
    lines.push(`### In Plain Language`);
    lines.push(lesson.plain_summary);
    lines.push(``);
    if (lesson.step_by_step.length > 0) {
      lines.push(`### Step-by-Step`);
      lesson.step_by_step.forEach((step, sIdx) => {
        lines.push(`${sIdx + 1}. ${step}`);
      });
      lines.push(``);
    }
    if (lesson.analogy) {
      lines.push(`### Everyday Analogy`);
      lines.push(lesson.analogy);
      lines.push(``);
    }
    if (lesson.worked_example) {
      lines.push(`### Worked Example`);
      lines.push(lesson.worked_example);
      lines.push(``);
    }
    if (lesson.common_mistake) {
      lines.push(`### Common Trap & How to Avoid It`);
      lines.push(lesson.common_mistake);
      lines.push(``);
    }
    if (lesson.quick_check) {
      lines.push(`### Quick Self-Check`);
      lines.push(lesson.quick_check);
      lines.push(``);
    }
    lines.push(`---`);
    lines.push(``);
  });

  return lines.join("\n");
}

export function downloadStudyGuideMarkdown(boss: BossCard, guide: StudyGuide): void {
  const md = buildStudyGuideMarkdown(boss, guide);
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `socratic-rpg-study-guide-${makeSlug(boss.source_title)}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
