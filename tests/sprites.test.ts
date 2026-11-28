import { describe, it, expect } from "vitest";
import { bodies } from "../src/sprites/bodies.js";
import { faces, fled } from "../src/sprites/faces.js";
import { compose, spriteFor } from "../src/sprites/index.js";
import type { Stage, Mood } from "../src/streak.js";

const STAGES: Stage[] = ["egg", "baby", "young", "adult", "sage"];
const MOODS: Mood[] = ["happy", "pensive", "sad", "sleeping"];

function allGrids() {
  return [...Object.values(bodies), ...Object.values(faces), fled];
}

describe("sprites", () => {
  it("test_grid_dimensions: every combo grid is 16x16", () => {
    let count = 0;
    for (const stage of STAGES) {
      for (const mood of MOODS) {
        const g = spriteFor(stage, mood);
        expect(g.pixels).toHaveLength(16);
        for (const row of g.pixels) expect(row).toHaveLength(16);
        count++;
      }
    }
    const f = spriteFor("egg", "fled");
    expect(f.pixels).toHaveLength(16);
    expect(count).toBe(20);
  });

  it("test_palette_chars_known", () => {
    for (const g of allGrids()) {
      for (const row of g.pixels) {
        for (const ch of row) {
          expect(ch === "." || ch in g.palette, `char ${ch}`).toBe(true);
        }
      }
    }
  });

  it("test_compose_overrides", () => {
    const base = {
      size: 16 as const,
      palette: { b: "#000000" },
      pixels: Array<string>(16).fill("bbbbbbbbbbbbbbbb"),
    };
    const face = {
      size: 16 as const,
      palette: { e: "#111111" },
      pixels: Array<string>(16).fill("................"),
    };
    face.pixels[5] = ".e..............";
    const merged = compose(base, face);
    expect(merged.pixels[5][1]).toBe("e");
    expect(merged.pixels[6][0]).toBe("b");
    expect(merged.palette.e).toBe("#111111");
    expect(merged.palette.b).toBe("#000000");
  });

  it("test_spriteFor_fled_and_egg", () => {
    expect(spriteFor("egg", "fled")).toBe(fled);
    const egg = spriteFor("egg", "happy");
    expect(egg).toBe(bodies.egg);
    for (const row of egg.pixels) expect(row.includes("e")).toBe(false);
  });

  it("test_faces_differ", () => {
    const list = Object.values(faces);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        expect(JSON.stringify(list[i].pixels)).not.toBe(JSON.stringify(list[j].pixels));
      }
    }
  });
});
