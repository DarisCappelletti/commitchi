import { createHash } from "node:crypto";
import type { PixelGrid } from "./sprites/types.js";

export function renderSvg(grid: PixelGrid, scale = 8): string {
  const size = grid.size * scale;
  const rects: string[] = [];
  const eyes: string[] = [];
  for (let y = 0; y < grid.pixels.length; y++) {
    for (let x = 0; x < grid.pixels[y].length; x++) {
      const ch = grid.pixels[y][x];
      if (ch === ".") continue;
      const fill = grid.palette[ch] ?? "#000000";
      const rect = `<rect x="${x * scale}" y="${y * scale}" width="${scale}" height="${scale}" fill="${fill}"/>`;
      if (ch === "e") eyes.push(rect);
      else rects.push(rect);
    }
  }
  const style = [
    "@keyframes breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}",
    ".breathe{animation:breathe 2.5s ease-in-out infinite}",
    "@keyframes blink{0%,94%,100%{opacity:1}96%{opacity:0}}",
    ".blink{animation:blink 4s ease-in-out infinite}",
  ].join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" ` +
    `viewBox="0 0 ${size} ${size}"><style>${style}</style>` +
    `<g class="breathe">${rects.join("")}<g class="blink">${eyes.join("")}</g></g></svg>`
  );
}

export function spriteContentHash(svg: string): string {
  return createHash("sha256").update(svg).digest("hex").slice(0, 10);
}
