#!/usr/bin/env node
/**
 * Helper to record verified NB3 asset metadata in art/asset-meta.json
 * Usage: node scripts/update-meta.mjs --path hero/hero.webp --act hero --feature base-scene --route native --placeholder false
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const META_PATH = path.join(ROOT, "art", "asset-meta.json");

const flags = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) {
    const k = argv[i].slice(2);
    flags[k] = argv[i + 1];
    i++;
  }
}

const meta = fs.existsSync(META_PATH) ? JSON.parse(fs.readFileSync(META_PATH, "utf8")) : {};
if (!flags.path) {
  console.error("Missing --path");
  process.exit(1);
}
meta[flags.path] = {
  act: flags.act || flags.path.split("/")[0],
  nb3Feature: flags.feature || "nano-banana-3",
  route: flags.route || "native",
  placeholder: flags.placeholder === "true",
};
fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2) + "\n");
console.log("Updated meta:", flags.path, meta[flags.path]);
