import { describe, it, expect, vi, beforeEach } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config.js";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "commitchi-cfg-"));
  return () => rmSync(dir, { recursive: true, force: true });
});

describe("config", () => {
  it("test_defaults_without_file", () => {
    const c = loadConfig(undefined, {});
    expect(c.thresholds).toEqual({
      stage: { baby: 1, young: 3, adult: 7, sage: 30 },
      mood: { pensive: 1, sad: 3, sleeping: 7 },
      fled: 14,
    });
    expect(c.fled).toEqual({ enabled: true, after: 14 });
    expect(c.microstoria).toEqual(["daysLived", "bestStreak", "lastEvolution"]);
    expect(c.palette).toEqual({});
    expect(c.blockPosition).toBe("end");
  });

  it("missing file falls back to defaults", () => {
    expect(loadConfig(join(dir, "nope.yml"), {})).toEqual(loadConfig(undefined, {}));
  });

  it("test_yaml_overrides", () => {
    const p = join(dir, "commitchi.yml");
    writeFileSync(
      p,
      [
        "thresholds:",
        "  stage:",
        "    adult: 10",
        "fled:",
        "  enabled: false",
        "microstoria: false",
        "blockPosition: afterLastHeading",
        "palette:",
        "  b: '#ff0000'",
      ].join("\n"),
    );
    const c = loadConfig(p, {});
    expect(c.thresholds.stage.adult).toBe(10);
    expect(c.thresholds.stage.baby).toBe(1);
    expect(c.thresholds.fled).toBe(14);
    expect(c.fled.enabled).toBe(false);
    expect(c.microstoria).toBe(false);
    expect(c.blockPosition).toBe("afterLastHeading");
    expect(c.palette.b).toBe("#ff0000");
  });

  it("test_inputs_beat_yaml", () => {
    const p = join(dir, "commitchi.yml");
    writeFileSync(p, "fled:\n  after: 20\nthresholds:\n  stage:\n    adult: 10\n");
    const c = loadConfig(p, { fledAfter: "5", stageAdult: "12" });
    expect(c.fled.after).toBe(5);
    expect(c.thresholds.stage.adult).toBe(12);
  });

  it("test_unknown_microstoria_field_ignored", () => {
    const p = join(dir, "commitchi.yml");
    writeFileSync(p, "microstoria: [daysLived, bogus]\n");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const c = loadConfig(p, {});
    expect(c.microstoria).toEqual(["daysLived"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("bogus"));
    warn.mockRestore();
  });

  it("microstoria input as comma list or false", () => {
    const c = loadConfig(undefined, { microstoria: "daysLived" });
    expect(c.microstoria).toEqual(["daysLived"]);
    const off = loadConfig(undefined, { microstoria: "false" });
    expect(off.microstoria).toBe(false);
  });
});
