#!/usr/bin/env bash
# Render videos into the site: bash src/render.sh [ids...]
cd "$(dirname "$0")/.." || exit 1
mkdir -p ../public/course .cache/out
[ $# -eq 0 ] && set -- $(ls videos)
for v in "$@"; do
  (cd "videos/$v" && npx --no-install hyperframes render -o "../../.cache/out/$v.mp4" > "../../.cache/render-$v.log" 2>&1) || { echo "FAILED $v"; continue; }
  ffmpeg -v error -y -i ".cache/out/$v.mp4" -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -af alimiter=limit=0.8:level=false -c:a aac -b:a 160k -movflags +faststart "../public/course/$v.mp4"
  echo "$v $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 "../public/course/$v.mp4")"
done
