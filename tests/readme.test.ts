import { describe, it, expect } from "vitest";
import {
  MARKER_START,
  MARKER_END,
  renderBlock,
  updateReadme,
  type CreatureStatus,
} from "../src/readme.js";

const status: CreatureStatus = {
  stage: "adult",
  mood: "happy",
  streak: 12,
  bestStreak: 15,
  daysLived: 43,
  lastEvolution: "2026-11-21",
};

describe("renderBlock", () => {
  it("test_status_line_placeholders", () => {
    const block = renderBlock(status, "commitchi.svg?v=abc", { microstoria: false });
    expect(block).toContain(MARKER_START);
    expect(block).toContain(MARKER_END);
    expect(block).toContain("![Commitchi](commitchi.svg?v=abc)");
    expect(block).toContain("Level: Adult | Streak: 12 days | Mood: Happy");
  });

  it("custom statusLine template", () => {
    const block = renderBlock(status, "commitchi.svg", {
      statusLine: "{mood} creature, {streak}!",
      microstoria: false,
    });
    expect(block).toContain("Happy creature, 12!");
  });

  it("test_microstoria_lines", () => {
    const block = renderBlock(status, "commitchi.svg", {
      microstoria: ["daysLived", "bestStreak", "lastEvolution"],
    });
    expect(block).toContain("- Days lived: 43");
    expect(block).toContain("- Best streak: 15 days");
    expect(block).toContain("- Last evolution: adult (2026-11-21)");
  });

  it("lastEvolution null omits its line", () => {
    const block = renderBlock({ ...status, lastEvolution: null }, "commitchi.svg", {
      microstoria: ["lastEvolution", "daysLived"],
    });
    expect(block).not.toContain("Last evolution");
    expect(block).toContain("- Days lived: 43");
  });

  it("test_fled_note", () => {
    const block = renderBlock(
      { ...status, mood: "fled" },
      "commitchi.svg?v=abc",
      { microstoria: ["daysLived"] },
    );
    expect(block).not.toContain("![Commitchi]");
    expect(block).not.toContain("Level:");
    expect(block).not.toContain("Days lived");
    expect(block).toContain("ran away");
    expect(block.toLowerCase()).toContain("commit");
  });
});

describe("updateReadme", () => {
  it("test_insert_into_existing_readme", () => {
    const readme = "# My profile\n\nHi there!\n";
    const out = updateReadme(readme, `${MARKER_START}\nblock\n${MARKER_END}`);
    expect(out).toContain("# My profile\n\nHi there!\n");
    expect(out).toContain("block");
    expect(out.indexOf("# My profile")).toBeLessThan(out.indexOf("block"));
  });

  it("test_replace_between_markers", () => {
    const readme = `before\n${MARKER_START}\nold\n${MARKER_END}\nafter\n`;
    const out = updateReadme(readme, `${MARKER_START}\nnew\n${MARKER_END}`);
    expect(out).toContain("before\n");
    expect(out).toContain("after\n");
    expect(out).toContain("new");
    expect(out).not.toContain("old");
  });

  it("test_idempotent_no_change", () => {
    const block = `${MARKER_START}\nsame\n${MARKER_END}`;
    const once = updateReadme("# t\n", block);
    expect(updateReadme(once, block)).toBe(once);
  });

  it("replaces the real block even when markers are quoted earlier", () => {
    const readme =
      "note with `<!-- commitchi:start -->` quoted\n\n" +
      `${MARKER_START}\nold\n${MARKER_END}\nafter\n`;
    const out = updateReadme(readme, `${MARKER_START}\nnew\n${MARKER_END}`);
    expect(out).toContain("quoted");
    expect(out).toContain("new");
    expect(out).not.toContain("old");
    expect(out.indexOf("quoted")).toBeLessThan(out.indexOf("new"));
  });

  it("throws when the start marker exists without an end marker", () => {
    expect(() => updateReadme("a\n" + MARKER_START + "\nb", MARKER_START + "\nx\n" + MARKER_END)).toThrow();
  });
});
