import type { Mood, Stage } from "./streak.js";

export const MARKER_START = "<!-- commitchi:start -->";
export const MARKER_END = "<!-- commitchi:end -->";

export const DEFAULT_STATUS_LINE = "Level: {stage} | Streak: {streak} days | Mood: {mood}";

export interface CreatureStatus {
  stage: Stage;
  mood: Mood;
  streak: number;
  bestStreak: number;
  daysLived: number;
  lastEvolution: string | null;
}

export interface BlockConfig {
  statusLine?: string;
  microstoria: string[] | false;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const MICROSTORIA_LABELS: Record<string, (status: CreatureStatus) => string> = {
  daysLived: (s) => `- Days lived: ${s.daysLived}`,
  bestStreak: (s) => `- Best streak: ${s.bestStreak} days`,
  lastEvolution: (s) =>
    s.lastEvolution ? `- Last evolution: ${s.stage} (${s.lastEvolution})` : "",
};

export function renderBlock(
  status: CreatureStatus,
  spriteRef: string,
  cfg: BlockConfig,
): string {
  if (status.mood === "fled") {
    const note = `🥀 My Commitchi ran away after ${status.daysLived} days. A commit will call it back.`;
    return `${MARKER_START}\n${note}\n${MARKER_END}`;
  }
  const lines: string[] = [`![Commitchi](${spriteRef})`];
  const template = cfg.statusLine ?? DEFAULT_STATUS_LINE;
  lines.push(
    template
      .replaceAll("{stage}", cap(status.stage))
      .replaceAll("{streak}", String(status.streak))
      .replaceAll("{mood}", cap(status.mood)),
  );
  if (cfg.microstoria) {
    for (const field of cfg.microstoria) {
      const line = MICROSTORIA_LABELS[field]?.(status);
      if (line) lines.push(line);
    }
  }
  return `${MARKER_START}\n${lines.join("\n\n")}\n${MARKER_END}`;
}

export function updateReadme(
  readme: string,
  block: string,
  position: "end" | "afterLastHeading" = "end",
): string {
  const start = readme.lastIndexOf(MARKER_START);
  if (start === -1) {
    if (position === "afterLastHeading") {
      const lines = readme.split("\n");
      let lastHeading = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/^#{1,6} /.test(lines[i])) lastHeading = i;
      }
      if (lastHeading >= 0) {
        lines.splice(lastHeading + 1, 0, "", block);
        return lines.join("\n");
      }
    }
    const base = readme.endsWith("\n") ? readme : readme + "\n";
    return `${base}\n${block}\n`;
  }
  const end = readme.indexOf(MARKER_END, start + MARKER_START.length);
  if (end === -1) {
    throw new Error(
      "commitchi: README has a 'commitchi:start' marker without a matching 'commitchi:end'",
    );
  }
  return readme.slice(0, start) + block + readme.slice(end + MARKER_END.length);
}
