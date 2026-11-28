import type { Stage, Mood } from "../streak.js";
import type { PixelGrid } from "./types.js";
import { bodies } from "./bodies.js";
import { faces, fled } from "./faces.js";

export function compose(base: PixelGrid, face: PixelGrid): PixelGrid {
  return {
    size: 16,
    palette: { ...base.palette, ...face.palette },
    pixels: base.pixels.map((row, y) =>
      row
        .split("")
        .map((ch, x) => (face.pixels[y][x] !== "." ? face.pixels[y][x] : ch))
        .join(""),
    ),
  };
}

export function spriteFor(stage: Stage, mood: Mood): PixelGrid {
  if (mood === "fled") return fled;
  if (stage === "egg") return bodies.egg;
  return compose(bodies[stage], faces[mood]);
}
