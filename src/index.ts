import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  currentStreak,
  daysSinceLastContribution,
  diffDays,
  moodFromDaysSince,
  stageFromPeak,
} from "./streak.js";
import { loadState, updateState, saveState } from "./state.js";
import { loadConfig } from "./config.js";
import { fetchDays } from "./fetchContributions.js";
import { renderSvg, spriteContentHash } from "./render.js";
import { spriteFor } from "./sprites/index.js";
import { renderBlock, updateReadme } from "./readme.js";
import { syncFromOrigin, commitIfChanged } from "./git.js";

function inputsFromEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (!key.startsWith("INPUT_") || value === undefined) continue;
    const camel = key
      .slice(6)
      .toLowerCase()
      .split("_")
      .map((part, i) => (i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
      .join("");
    out[camel] = value;
  }
  return out;
}

export async function run(env: NodeJS.ProcessEnv, fetchFn?: typeof fetch): Promise<void> {
  const workspace = env.GITHUB_WORKSPACE ?? process.cwd();
  const token = env.INPUT_TOKEN ?? env.GITHUB_TOKEN;
  const actor = env.GITHUB_ACTOR ?? "commitchi";
  await syncFromOrigin(workspace);
  const cfg = loadConfig(
    env.INPUT_CONFIG_PATH ?? join(workspace, "commitchi.yml"),
    inputsFromEnv(env),
  );

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const login = (env.GITHUB_REPOSITORY ?? "").split("/")[0];
  if (!login) {
    throw new Error("GITHUB_REPOSITORY is not set: cannot determine whose contributions to fetch");
  }
  const days = await fetchDays(token ?? "", login, fetchFn ?? fetch);

  const statePath = join(workspace, "commitchi-state.json");
  const existing = loadState(statePath);
  const birth = existing?.birth ?? today;

  const streak = currentStreak(days.filter((d) => d.date >= birth), today);
  const daysSince =
    daysSinceLastContribution(days.filter((d) => d.date >= birth), today) ?? diffDays(today, birth);
  const peak = Math.max(existing?.peakStreak ?? 0, streak);
  const stage = stageFromPeak(peak, cfg.thresholds);
  const mood = moodFromDaysSince(daysSince, cfg.thresholds, cfg.fled.enabled);
  const state = updateState(existing, streak, stage, today, mood === "fled");

  const status = {
    stage,
    mood,
    streak,
    bestStreak: state.peakStreak,
    daysLived: diffDays(today, birth) + 1,
    lastEvolution: state.lastEvolution,
  };

  const grid = spriteFor(stage, mood);
  const palette =
    Object.keys(cfg.palette).length > 0 ? { ...grid.palette, ...cfg.palette } : grid.palette;
  const svg = renderSvg({ ...grid, palette });
  const hash = spriteContentHash(svg);

  const readmePath = join(workspace, "README.md");
  const svgPath = join(workspace, "commitchi.svg");
  const oldReadme = readFileSync(readmePath, "utf8");
  const oldSvg = existsSync(svgPath) ? readFileSync(svgPath, "utf8") : "";
  const newReadme = updateReadme(
    oldReadme,
    renderBlock(status, `commitchi.svg?v=${hash}`, {
      statusLine: cfg.statusLine,
      microstoria: cfg.microstoria,
    }),
    cfg.blockPosition,
  );

  const changed: string[] = [];
  if (newReadme !== oldReadme) {
    writeFileSync(readmePath, newReadme);
    changed.push("README.md");
  }
  if (svg !== oldSvg) {
    writeFileSync(svgPath, svg);
    changed.push("commitchi.svg");
  }
  if (JSON.stringify(existing) !== JSON.stringify(state)) {
    saveState(statePath, state);
    changed.push("commitchi-state.json");
  }
  if (changed.length === 0) return;
  await commitIfChanged(
    changed,
    "chore(commitchi): update creature [skip ci]",
    workspace,
    actor,
  );
}
