export type Stage = "egg" | "baby" | "young" | "adult" | "sage";
export type Mood = "happy" | "pensive" | "sad" | "sleeping" | "fled";

export interface Day {
  date: string;
  count: number;
}

export interface Thresholds {
  stage: { baby: number; young: number; adult: number; sage: number };
  mood: { pensive: number; sad: number; sleeping: number };
  fled: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  stage: { baby: 1, young: 3, adult: 7, sage: 30 },
  mood: { pensive: 1, sad: 3, sleeping: 7 },
  fled: 14,
};

const DAY_MS = 86_400_000;

function toUtcMs(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function shiftDate(date: string, days: number): string {
  return fromUtcMs(toUtcMs(date) + days * DAY_MS);
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUtcMs(a) - toUtcMs(b)) / DAY_MS);
}

export function currentStreak(days: Day[], today: string): number {
  const green = new Set(days.filter((d) => d.count > 0).map((d) => d.date));
  let anchor: string | null = null;
  if (green.has(today)) anchor = today;
  else if (green.has(shiftDate(today, -1))) anchor = shiftDate(today, -1);
  if (!anchor) return 0;
  let n = 0;
  let cur = anchor;
  while (green.has(cur)) {
    n++;
    cur = shiftDate(cur, -1);
  }
  return n;
}

export function daysSinceLastContribution(days: Day[], today: string): number | undefined {
  const last = days
    .filter((d) => d.count > 0 && d.date <= today)
    .map((d) => d.date)
    .sort()
    .at(-1);
  if (last === undefined) return undefined;
  return diffDays(today, last);
}

export function stageFromPeak(peakStreak: number, t: Thresholds): Stage {
  if (peakStreak >= t.stage.sage) return "sage";
  if (peakStreak >= t.stage.adult) return "adult";
  if (peakStreak >= t.stage.young) return "young";
  if (peakStreak >= t.stage.baby) return "baby";
  return "egg";
}

export function moodFromDaysSince(
  daysSince: number | undefined,
  t: Thresholds,
  fledEnabled: boolean,
): Mood {
  if (daysSince === undefined) return fledEnabled ? "fled" : "sleeping";
  if (fledEnabled && daysSince >= t.fled) return "fled";
  if (daysSince >= t.mood.sleeping) return "sleeping";
  if (daysSince >= t.mood.sad) return "sad";
  if (daysSince >= t.mood.pensive) return "pensive";
  return "happy";
}
