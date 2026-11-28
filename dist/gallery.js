// scripts/gallery.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// src/sprites/bodies.ts
var bodies = {
  egg: {
    size: 16,
    palette: { s: "#f2e3bd", c: "#c99a5b" },
    pixels: [
      "................",
      "................",
      "................",
      "......ssss......",
      ".....ssssss.....",
      "....ssssssss....",
      "....ssccssss....",
      "....ssssccss....",
      "....ssssssss....",
      "....scssscss....",
      "....ssssssss....",
      ".....ssssss.....",
      "......ssss......",
      "................",
      "................",
      "................"
    ]
  },
  baby: {
    size: 16,
    palette: { b: "#3ec6a8", l: "#bfe8d9" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....bbbbbb.....",
      "....bbbbbbbb....",
      "....bbbbbbbb....",
      "....blllllb.....",
      ".....bbbbbb.....",
      "................",
      "................"
    ]
  },
  young: {
    size: 16,
    palette: { b: "#3ec6a8", l: "#bfe8d9" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....bbbbbbbb....",
      "...bbbbbbbbbb...",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbllllllllbb..",
      "...bbbbbbbbbb...",
      "....bbbbbbbb....",
      "................"
    ]
  },
  adult: {
    size: 16,
    palette: { b: "#3ec6a8", l: "#bfe8d9" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....bbbbbb.....",
      "....bbbbbbbb....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      "..bbbbbbbbbbbb..",
      ".bbbbbbbbbbbbbb.",
      ".bbllllllllllbb.",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "................"
    ]
  },
  sage: {
    size: 16,
    palette: { b: "#3ec6a8", l: "#bfe8d9", w: "#ffffff" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "......wwww......",
      "....wwwwwwww....",
      "....bbbbbbbb....",
      "...bbbbbbbbbb...",
      "..bbbbbbbbbbbb..",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      ".bbbbbbbbbbbbbb.",
      ".bbllllllllllbb.",
      "..bbbbbbbbbbbb..",
      "...bbbbbbbbbb...",
      "................"
    ]
  }
};

// src/sprites/faces.ts
var faces = {
  happy: {
    size: 16,
    palette: { e: "#243b4a", p: "#ff9db1", m: "#243b4a" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....e....e.....",
      "....p......p....",
      "......mmmm......",
      "................",
      "................",
      "................"
    ]
  },
  pensive: {
    size: 16,
    palette: { e: "#243b4a", m: "#243b4a" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....e....e.....",
      "................",
      ".......mm.......",
      "................",
      "................",
      "................"
    ]
  },
  sad: {
    size: 16,
    palette: { e: "#243b4a", w: "#9fd8ff", m: "#243b4a" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".....e....e.....",
      "......w.........",
      ".....m....m.....",
      "......mm........",
      "................",
      "................"
    ]
  },
  sleeping: {
    size: 16,
    palette: { k: "#243b4a", m: "#243b4a", z: "#9fd8ff" },
    pixels: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..........z.....",
      "................",
      "............z...",
      ".....k....k.....",
      "................",
      ".......m........",
      "................",
      "................",
      "................"
    ]
  }
};
var fled = {
  size: 16,
  palette: { s: "#f2e3bd", c: "#c99a5b" },
  pixels: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "....ssssss......",
    "...sssssssss....",
    "...ssscssss.....",
    "................",
    "......ssssss....",
    ".....sssssss....",
    ".....sscssss....",
    "......ssss......",
    "................"
  ]
};

// src/sprites/index.ts
function compose(base, face) {
  return {
    size: 16,
    palette: { ...base.palette, ...face.palette },
    pixels: base.pixels.map(
      (row, y) => row.split("").map((ch, x) => face.pixels[y][x] !== "." ? face.pixels[y][x] : ch).join("")
    )
  };
}
function spriteFor(stage, mood) {
  if (mood === "fled") return fled;
  if (stage === "egg") return bodies.egg;
  return compose(bodies[stage], faces[mood]);
}

// src/render.ts
function renderSvg(grid, scale = 8) {
  const size = grid.size * scale;
  const rects = [];
  const eyes = [];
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
    ".blink{animation:blink 4s ease-in-out infinite}"
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><style>${style}</style><g class="breathe">${rects.join("")}<g class="blink">${eyes.join("")}</g></g></svg>`;
}

// scripts/gallery.ts
var STAGES = ["egg", "baby", "young", "adult", "sage"];
var MOODS = ["happy", "pensive", "sad", "sleeping"];
function galleryFileNames() {
  const names = [];
  for (const stage of STAGES) {
    for (const mood of MOODS) {
      names.push(`${stage}-${mood}.svg`);
    }
  }
  names.push("fled.svg");
  return names.sort();
}
function writeGallery(outDir) {
  const files = /* @__PURE__ */ new Map();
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
var entry = pathToFileURL(process.argv[1] ?? "").href;
if (import.meta.url === entry) {
  const out = process.argv[2] ?? join("docs", "sprites");
  console.log(`wrote ${writeGallery(out)} sprites to ${out}`);
}
export {
  galleryFileNames,
  writeGallery
};
