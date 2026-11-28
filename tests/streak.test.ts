import { describe, it, expect } from "vitest";
import {
  currentStreak,
  daysSinceLastContribution,
  stageFromPeak,
  moodFromDaysSince,
  DEFAULT_THRESHOLDS,
  type Day,
} from "../src/streak.js";

const T = DEFAULT_THRESHOLDS;

function d(date: string, count = 1): Day {
  return { date, count };
}

describe("state machine", () => {
  it("test_egg_new_account: no green days at all", () => {
    expect(currentStreak([], "2026-11-28")).toBe(0);
    expect(currentStreak([d("2026-01-01", 0)], "2026-11-28")).toBe(0);
    expect(stageFromPeak(0, T)).toBe("egg");
    expect(moodFromDaysSince(undefined, T, false)).toBe("sleeping");
  });

  it("test_streak_survives_overnight: green yesterday, not today", () => {
    const days = [d("2026-11-27"), d("2026-11-26")];
    expect(currentStreak(days, "2026-11-28")).toBe(2);
    expect(daysSinceLastContribution(days, "2026-11-28")).toBe(1);
    expect(moodFromDaysSince(1, T, true)).toBe("pensive");
  });

  it("streak counts consecutive days ending today", () => {
    const days = [d("2026-11-28"), d("2026-11-27"), d("2026-11-25")];
    expect(currentStreak(days, "2026-11-28")).toBe(2);
    expect(daysSinceLastContribution(days, "2026-11-28")).toBe(0);
    expect(moodFromDaysSince(0, T, true)).toBe("happy");
  });

  it("streak is 0 when neither today nor yesterday is green", () => {
    const days = [d("2026-11-26")];
    expect(currentStreak(days, "2026-11-28")).toBe(0);
    expect(daysSinceLastContribution(days, "2026-11-28")).toBe(2);
    expect(moodFromDaysSince(2, T, true)).toBe("pensive");
  });

  it("test_stage_thresholds", () => {
    expect(stageFromPeak(3, T)).toBe("young");
    expect(stageFromPeak(7, T)).toBe("adult");
    expect(stageFromPeak(30, T)).toBe("sage");
    expect(stageFromPeak(29, T)).toBe("adult");
    expect(stageFromPeak(1, T)).toBe("baby");
  });

  it("test_fled_at_14", () => {
    expect(moodFromDaysSince(13, T, true)).toBe("sleeping");
    expect(moodFromDaysSince(14, T, true)).toBe("fled");
  });

  it("test_fled_disabled_returns_sleeping", () => {
    expect(moodFromDaysSince(20, T, false)).toBe("sleeping");
    expect(moodFromDaysSince(7, T, false)).toBe("sleeping");
    expect(moodFromDaysSince(3, T, false)).toBe("sad");
  });
});
