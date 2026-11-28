import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spriteFor } from "../src/sprites/index.js";
import { renderSvg } from "../src/render.js";
import type { Mood, Stage } from "../src/streak.js";

const STAGES: Stage[] = ["egg", "baby", "young", "adult", "sage"];
const MOODS: Mood[] = ["happy", "pensive", "sad", "sleeping"];

export function galleryFileNames(): string[] {
  const names: string[] = [];
  for (const stage of STAGES) {
    for (const mood of MOODS) {
      names.push(`${stage}-${mood}.svg`);
    }
  }
  names.push("fled.svg");
  return names.sort();
}

export function writeGallery(outDir: string): number {
  const files = new Map<string, string>();
  for (const stage of STAGES) {
    for (const mood of MOODS) {
      files.set(`${stage}-${mood}.svg`, renderSvg(spriteFor(stage, mood)));
    }
  }
  files.set("fled.svg", renderSvg(spriteFor("egg", "fled")));
  mkdirSync(outDir, { recursive: true });
  for (const [name, svg] of files) {
    writeFileSync(join(outDir, name), svg);
  }
  return files.size;
}
