import { describe, it, expect, beforeEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadState, saveState, updateState } from "../src/state.js";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "commitchi-"));
  return () => rmSync(dir, { recursive: true, force: true });
});

describe("state", () => {
  it("test_rebirth_on_missing_state", () => {
    expect(loadState(join(dir, "missing.json"))).toBeUndefined();
    const s = updateState(undefined, 3, "young", "2026-11-28");
    expect(s).toEqual({
      version: 1,
      birth: "2026-11-28",
      peakStreak: 3,
      stage: "young",
      lastEvolution: "2026-11-28",
      fled: false,
    });
  });

  it("test_rebirth_on_corrupt_state", () => {
    const p = join(dir, "commitchi-state.json");
    writeFileSync(p, "{corrupt");
    expect(loadState(p)).toBeUndefined();
    const s = updateState(loadState(p), 0, "egg", "2026-11-28");
    expect(s.birth).toBe("2026-11-28");
    expect(s.peakStreak).toBe(0);
  });

  it("test_peak_only_grows", () => {
    const existing = {
      version: 1 as const,
      birth: "2026-10-01",
      peakStreak: 7,
      stage: "adult" as const,
      lastEvolution: "2026-10-08",
      fled: false,
    };
    const s = updateState(existing, 2, "adult", "2026-11-28");
    expect(s.peakStreak).toBe(7);
    expect(s.birth).toBe("2026-10-01");
    const grown = updateState(existing, 8, "sage", "2026-11-28");
    expect(grown.peakStreak).toBe(8);
  });

  it("test_last_evolution_updates_on_stage_change", () => {
    const existing = {
      version: 1 as const,
      birth: "2026-10-01",
      peakStreak: 3,
      stage: "young" as const,
      lastEvolution: "2026-10-04",
      fled: false,
    };
    const same = updateState(existing, 3, "young", "2026-11-28");
    expect(same.lastEvolution).toBe("2026-10-04");
    const evolved = updateState(existing, 4, "adult", "2026-11-28");
    expect(evolved.lastEvolution).toBe("2026-11-28");
    expect(evolved.stage).toBe("adult");
  });

  it("test_fled_recovers_on_streak", () => {
    const fled = {
      version: 1 as const,
      birth: "2026-10-01",
      peakStreak: 5,
      stage: "young" as const,
      lastEvolution: "2026-10-04",
      fled: true,
    };
    const s = updateState(fled, 1, "baby", "2026-11-28");
    expect(s.fled).toBe(false);
    const still = updateState(fled, 0, "egg", "2026-11-28");
    expect(still.fled).toBe(true);
  });

  it("test_fled_rebirth_resets_progress", () => {
    const sageFled = {
      version: 1 as const,
      birth: "2026-09-01",
      peakStreak: 30,
      stage: "sage" as const,
      lastEvolution: "2026-10-01",
      fled: true,
    };
    const s = updateState(sageFled, 1, "egg", "2026-11-28");
    expect(s.fled).toBe(false);
    expect(s.stage).toBe("egg");
    expect(s.peakStreak).toBe(1);
    expect(s.birth).toBe("2026-11-28");
    expect(s.lastEvolution).toBe("2026-11-28");
  });

  it("saveState writes readable JSON that loadState returns", () => {
    const p = join(dir, "commitchi-state.json");
    const s = updateState(undefined, 2, "baby", "2026-11-28");
    saveState(p, s);
    expect(loadState(p)).toEqual(s);
  });
});
