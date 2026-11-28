import { describe, it, expect } from "vitest";
import { renderSvg, spriteContentHash } from "../src/render.js";
import { spriteFor } from "../src/sprites/index.js";
import type { PixelGrid } from "../src/sprites/types.js";

const grid: PixelGrid = {
  size: 16,
  palette: { b: "#000000", e: "#222222" },
  pixels: [
    "b...............",
    "e...............",
    ...Array<string>(14).fill("................"),
  ],
};

describe("render", () => {
  it("test_rect_count_matches_cells", () => {
    const svg = renderSvg(grid);
    expect((svg.match(/<rect /g) ?? []).length).toBe(2);
    const baby = renderSvg(spriteFor("baby", "happy"));
    const cells = spriteFor("baby", "happy").pixels.join("").split("").filter((c) => c !== ".").length;
    expect((baby.match(/<rect /g) ?? []).length).toBe(cells);
  });

  it("test_css_animations_present", () => {
    const svg = renderSvg(spriteFor("baby", "happy"));
    expect((svg.match(/@keyframes/g) ?? []).length).toBe(2);
    expect(svg).toContain("animation:");
  });

  it("test_dimensions", () => {
    const svg = renderSvg(grid);
    expect(svg).toContain('width="128"');
    expect(svg).toContain('height="128"');
  });

  it("test_hash_deterministic", () => {
    const a = renderSvg(grid);
    const b = renderSvg(grid);
    expect(spriteContentHash(a)).toBe(spriteContentHash(b));
    expect(spriteContentHash(a)).toHaveLength(10);
    expect(spriteContentHash(a)).not.toBe(spriteContentHash(a.replace("#000000", "#ffffff")));
  });

  it("eyes get blink class, body wrapped in breathe group", () => {
    const svg = renderSvg(grid);
    expect(svg).toContain('class="blink"');
    expect(svg).toContain('class="breathe"');
  });
});
