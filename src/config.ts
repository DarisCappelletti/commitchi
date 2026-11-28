import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { DEFAULT_THRESHOLDS, type Thresholds } from "./streak.js";

export const KNOWN_MICROSTORIA = ["daysLived", "bestStreak", "lastEvolution"];

export interface Config {
  thresholds: Thresholds;
  fled: { enabled: boolean; after: number };
  microstoria: string[] | false;
  palette: Record<string, string>;
  statusLine?: string;
  blockPosition: "end" | "afterLastHeading";
}

export function defaultConfig(): Config {
  return {
    thresholds: structuredClone(DEFAULT_THRESHOLDS),
    fled: { enabled: true, after: DEFAULT_THRESHOLDS.fled },
    microstoria: [...KNOWN_MICROSTORIA],
    palette: {},
    blockPosition: "end",
  };
}

type Raw = Record<string, unknown>;

function isRecord(v: unknown): v is Raw {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function applyMicrostoria(c: Config, value: unknown): void {
  if (value === false) {
    c.microstoria = false;
    return;
  }
  if (!Array.isArray(value)) return;
  const list = value.filter((f): f is string => typeof f === "string");
  const unknown = list.filter((f) => !KNOWN_MICROSTORIA.includes(f));
  if (unknown.length > 0) {
    console.warn(`commitchi: ignoring unknown microstoria fields: ${unknown.join(", ")}`);
  }
  c.microstoria = list.filter((f) => KNOWN_MICROSTORIA.includes(f));
}

function applyFled(c: Config, raw: Raw): void {
  if (typeof raw.after === "number") {
    c.fled.after = raw.after;
    c.thresholds.fled = raw.after;
  }
  if (raw.enabled !== undefined) c.fled.enabled = raw.enabled !== false;
}

function applyRaw(cfg: Config, raw: Raw): void {
  const th = isRecord(raw.thresholds) ? raw.thresholds : {};
  const st = isRecord(th.stage) ? th.stage : {};
  const mo = isRecord(th.mood) ? th.mood : {};
  for (const [key, node] of [
    ["baby", st.baby],
    ["young", st.young],
    ["adult", st.adult],
    ["sage", st.sage],
  ] as const) {
    if (typeof node === "number") cfg.thresholds.stage[key] = node;
  }
  for (const [key, node] of [
    ["pensive", mo.pensive],
    ["sad", mo.sad],
    ["sleeping", mo.sleeping],
  ] as const) {
    if (typeof node === "number") cfg.thresholds.mood[key] = node;
  }
  if (typeof th.fled === "number") {
    cfg.thresholds.fled = th.fled;
    cfg.fled.after = th.fled;
  }
  if (isRecord(raw.fled)) applyFled(cfg, raw.fled);
  if (raw.microstoria !== undefined) applyMicrostoria(cfg, raw.microstoria);
  if (isRecord(raw.palette)) {
    cfg.palette = Object.fromEntries(
      Object.entries(raw.palette).filter(([, v]) => typeof v === "string"),
    ) as Record<string, string>;
  }
  if (typeof raw.statusLine === "string") cfg.statusLine = raw.statusLine;
  if (raw.blockPosition === "afterLastHeading" || raw.blockPosition === "end") {
    cfg.blockPosition = raw.blockPosition;
  }
}

function applyInputs(cfg: Config, inputs: Record<string, string>): void {
  const numeric: Record<string, number> = {
    stageBaby: cfg.thresholds.stage.baby,
    stageYoung: cfg.thresholds.stage.young,
    stageAdult: cfg.thresholds.stage.adult,
    stageSage: cfg.thresholds.stage.sage,
    moodPensive: cfg.thresholds.mood.pensive,
    moodSad: cfg.thresholds.mood.sad,
    moodSleeping: cfg.thresholds.mood.sleeping,
  };
  for (const [key, value] of Object.entries(inputs)) {
    if (value === undefined || value === "") continue;
    const n = Number(value);
    if (key in numeric && Number.isFinite(n)) {
      numeric[key] = n;
      continue;
    }
    if (key === "fledAfter" && Number.isFinite(n)) {
      cfg.fled.after = n;
      cfg.thresholds.fled = n;
      continue;
    }
    if (key === "fledEnabled") {
      cfg.fled.enabled = value !== "false";
      continue;
    }
    if (key === "microstoria") {
      applyMicrostoria(
        cfg,
        value === "false" ? false : value.split(",").map((s) => s.trim()).filter(Boolean),
      );
      continue;
    }
    if (key === "statusLine") cfg.statusLine = value;
    if (key === "blockPosition" && (value === "afterLastHeading" || value === "end")) {
      cfg.blockPosition = value;
    }
  }
  cfg.thresholds.stage.baby = numeric.stageBaby;
  cfg.thresholds.stage.young = numeric.stageYoung;
  cfg.thresholds.stage.adult = numeric.stageAdult;
  cfg.thresholds.stage.sage = numeric.stageSage;
  cfg.thresholds.mood.pensive = numeric.moodPensive;
  cfg.thresholds.mood.sad = numeric.moodSad;
  cfg.thresholds.mood.sleeping = numeric.moodSleeping;
}

export function loadConfig(yamlPath: string | undefined, inputs: Record<string, string>): Config {
  const cfg = defaultConfig();
  if (yamlPath) {
    let raw: unknown;
    try {
      raw = parse(readFileSync(yamlPath, "utf8"));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        console.warn(`commitchi: could not read config ${yamlPath}: ${String(err)}`);
      }
      raw = undefined;
    }
    if (isRecord(raw)) applyRaw(cfg, raw);
  }
  applyInputs(cfg, inputs);
  return cfg;
}
