import { describe, it, expect, beforeEach } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeGallery, galleryFileNames } from "../scripts/gallery.js";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "commitchi-gal-"));
  return () => rmSync(dir, { recursive: true, force: true });
});

describe("gallery", () => {
  it("writes 21 valid sprites", () => {
    const count = writeGallery(dir);
    expect(count).toBe(21);
    expect(readdirSync(dir).sort()).toEqual(galleryFileNames());
    for (const name of readdirSync(dir)) {
      const svg = readFileSync(join(dir, name), "utf8");
      expect(svg).toContain("<svg");
    }
  });

  it("includes fled and egg sprites", () => {
    const names = galleryFileNames();
    expect(names).toContain("fled.svg");
    expect(names).toContain("egg-happy.svg");
    expect(names).toContain("sage-sleeping.svg");
  });
});
