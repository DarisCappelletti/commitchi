import { readFileSync, writeFileSync } from "node:fs";
import type { Stage } from "./streak.js";

export interface CreatureState {
  version: 1;
  birth: string;
  peakStreak: number;
  stage: Stage | null;
  lastEvolution: string | null;
  fled: boolean;
}

export function loadState(path: string): CreatureState | undefined {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw) as CreatureState;
    if (parsed?.version !== 1 || typeof parsed?.birth !== "string") return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

export function saveState(path: string, state: CreatureState): void {
  writeFileSync(path, JSON.stringify(state, null, 2) + "\n");
}

export function updateState(
  state: CreatureState | undefined,
  streak: number,
  stage: Stage,
  today: string,
  fledNow = false,
): CreatureState {
  if (state === undefined) {
    return {
      version: 1,
      birth: today,
      peakStreak: Math.max(streak, 0),
      stage,
      lastEvolution: today,
      fled: fledNow,
    };
  }
  if (state.fled && streak > 0) {
    return {
      version: 1,
      birth: today,
      peakStreak: Math.max(streak, 0),
      stage,
      lastEvolution: today,
      fled: false,
    };
  }
  const stageChanged = state.stage !== stage;
  return {
    ...state,
    peakStreak: Math.max(state.peakStreak, Math.max(streak, 0)),
    stage,
    lastEvolution: stageChanged ? today : state.lastEvolution,
    fled: fledNow ? true : streak > 0 ? false : state.fled,
  };
}
