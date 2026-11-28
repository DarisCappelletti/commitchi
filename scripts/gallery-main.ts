import { join } from "node:path";
import { writeGallery } from "./gallery.js";

const out = process.argv[2] ?? join("docs", "sprites");
console.log(`wrote ${writeGallery(out)} sprites to ${out}`);
