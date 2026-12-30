# Course videos

Eighteen HyperFrames videos, 1920x1080 at 30 fps, one project per video in `videos/`.
`videos/*/index.html` is generated. Change the sources in `src/` instead.

| To change | Edit | Then run (in `course-videos/`) |
| --- | --- | --- |
| Words or subtitle position | `src/lines.mjs` | `python src/voice.py <id>`, `node src/build.mjs <id>`, `bash src/render.sh <id>`, `node src/transcripts.mjs`, `bash src/posters.sh` |
| Drawing, motion, sound effects | `src/scenes-core.mjs`, `src/scenes-deep.mjs`, `src/scenes-choices.mjs` (part 3) | `node src/build.mjs <id>`, `bash src/render.sh <id>` |
| Look over a video | | `python src/sheet.py <id>` writes one frame per subtitle to `.cache/snap/<id>` |

- Voice: VoiceStudio (`http://localhost:3900`), profile `elizabeth`. It must be running for `voice.py`.
- Set `PYTHONUTF8=1` for the Python scripts on Windows.
- Subtitles are part of the picture, next to the thing being explained, never at the bottom.
- Numbers shown for the student network come from the site's own engine (`data.json`, `weights.json`).
- Maps, scores and curves in the part 3 videos are real results too: `src/export-choices.ts` writes `choices.json`
  (bundle it with esbuild, then run it with node).
- Sound effect credits: `shared/sfx/CREDITS.md`.
