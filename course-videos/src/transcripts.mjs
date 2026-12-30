// writes src/lib/course/videos.json: title, length and transcript of every course video
import fs from "node:fs"; import { VIDEOS, tokens } from "./lines.mjs";
const o = {};
for (const [id, v] of Object.entries(VIDEOS)) {
  const f = new URL(`../videos/${id}/timing.json`, import.meta.url);
  o[id] = { title: v.title, seconds: fs.existsSync(f) ? Math.round(JSON.parse(fs.readFileSync(f)).duration) : 45,
    transcript: Object.values(v.lines).map((ph) => ph.map((q) => tokens(q.t).map((t) => t.show).join(" ")).join(" ")) };
}
fs.writeFileSync(new URL("../../src/lib/course/videos.json", import.meta.url), JSON.stringify(o, null, 2) + "\n");
