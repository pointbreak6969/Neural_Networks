// node src/build.mjs [id ...]  ->  videos/<id>/index.html + assets
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { page } from "./kit.mjs"; import { VIDEOS } from "./lines.mjs"; import { scenes as core } from "./scenes-core.mjs"; 
const deep = fs.existsSync(new URL("./scenes-deep.mjs", import.meta.url)) ? (await import("./scenes-deep.mjs")).scenes : {};
const choices = (await import("./scenes-choices.mjs")).scenes;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), scenes = { ...core, ...deep, ...choices };
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(VIDEOS)) {
  if (!scenes[id]) { console.log("no scene", id); continue; }
  const d = path.join(root, "videos", id);
  if (!fs.existsSync(path.join(d, "timing.json"))) { console.log("no voice yet", id); continue; }
  fs.cpSync(path.join(root, "shared"), path.join(d, "assets"), { recursive: true });
  try { fs.writeFileSync(path.join(d, "index.html"), page(id, scenes[id])); }
  catch (e) { console.log("FAILED", e.message); process.exitCode = 1; continue; }
  fs.writeFileSync(path.join(d, "hyperframes.json"), JSON.stringify({ name: id, version: "1.0.0", entry: "index.html", width: 1920, height: 1080, fps: 30 }, null, 2));
  console.log("built", id);
}
