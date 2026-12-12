#!/usr/bin/env bash
# One command: video/render.sh  ->  video/build/misstep-demo.mp4 + video/build/misstep-demo.srt
#
#   video/render.sh                                    (default: records a private copy of web/dist; run the web build first)
#   BASE=http://localhost:5173/ video/render.sh        (record any running dev server instead)
#   BASE=https://denizegememetoglu.github.io/misstep/ video/render.sh   (record the deployed app instead)
#   SKIP_RECORD=1 video/render.sh                      (re-assemble from the last recording)
#   SKIP_NARRATE=1 OUT_NAME=misstep-demo-v2 SKIP_RECORD=1 video/render.sh   (re-render Manim + re-assemble into a new file)
#   SPEED=1.05 video/render.sh                         (TTS speed, default 1.0)
#
# Steps: narrate (cached per text) -> manim segments (cached per source+narration) -> record app and slides -> assemble.
# Nothing here uploads or publishes anything.
set -euo pipefail
V="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$V")"
PY=(nice -n 15 "$V/.venv/bin/python")
export OMP_NUM_THREADS=2
MEDIA=/var/tmp/misstep-video/manim-media
mkdir -p "$V/build/manim" /var/tmp/misstep-video
cd "$V"

echo "== 1/4 narration"
if [ -z "${SKIP_NARRATE:-}" ]; then "${PY[@]}" narrate.py --speed "${SPEED:-1.0}"; else echo "skipped (SKIP_NARRATE)"; fi

echo "== 2/4 manim segments"
"${PY[@]}" - <<'PYEOF' > /var/tmp/misstep-video/manim-jobs.txt
import json
for s in json.load(open("shots.json"))["scenes"]:
    if s.get("manim"):
        print(s["id"], s["manim"], s["manim_file"])
PYEOF
while read -r sid cls file; do
  key=$( (cat manim/mcommon.py "manim/$file"; "${PY[@]}" -c "import json;print(json.load(open('build/narration.json'))['$sid'], json.load(open('build/durations.json'))['$sid'])") | sha1sum | cut -c1-16)
  if [ -f "build/manim/$cls.mp4" ] && [ "$(cat "build/manim/$cls.key" 2>/dev/null)" = "$key" ]; then
    echo "cached $cls"; continue
  fi
  rm -f "build/manim/$cls.mp4"
  echo "rendering $cls (1080p30)"
  if (cd manim && PS_NICE=1 timeout 900 nice -n 10 uv run -q --with manim manim -r 1920,1080 --fps 30 --disable_caching --media_dir "$MEDIA" "$file" "$cls" >/var/tmp/misstep-video/manim-$cls.log 2>&1); then
    cp "$MEDIA/videos/${file%.py}/1080p30/$cls.mp4" "build/manim/$cls.mp4"
    echo "$key" > "build/manim/$cls.key"
  else
    echo "WARNING: manim $cls failed or timed out; falling back to the HTML slide (log: /var/tmp/misstep-video/manim-$cls.log)"
  fi
done < /var/tmp/misstep-video/manim-jobs.txt

if [ -z "${SKIP_RECORD:-}" ]; then
  echo "== 3/4 record"
  SRV=""
  if [ -z "${BASE:-}" ]; then
    if [ -f "$ROOT/web/dist/index.html" ]; then
      # Serve a private copy of the built app (web/dist), so web/ can keep changing underneath us.
      SITE=/var/tmp/misstep-video/site
      rm -rf "$SITE"; mkdir -p "$SITE"
      if grep -q '"/misstep/' "$ROOT/web/dist/index.html"; then SUB=misstep/; else SUB=""; fi   # build base path
      mkdir -p "$SITE/$SUB"; cp -r "$ROOT/web/dist/." "$SITE/$SUB"
      (cd "$SITE" && exec python3 -m http.server 5197 --bind 127.0.0.1 >/var/tmp/misstep-video/site.log 2>&1) &
      SRV=$!
      BASE="http://127.0.0.1:5197/$SUB"
    else
      port=5199; BASE="http://localhost:$port/"
      (cd "$ROOT/web" && exec timeout 3000 npx vite --port "$port" --strictPort >/var/tmp/misstep-video/vite.log 2>&1) &
      SRV=$!   # record.mjs retries the first page load while vite starts
    fi
  fi
  trap '[ -n "$SRV" ] && kill $SRV 2>/dev/null || true' EXIT
  echo "recording $BASE"
  nice -n 15 node record.mjs --base "$BASE"
fi

echo "== 4/4 assemble"
"${PY[@]}" assemble.py
ls -la build/${OUT_NAME:-misstep-demo}.mp4 build/${OUT_NAME:-misstep-demo}.srt
