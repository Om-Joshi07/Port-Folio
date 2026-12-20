#!/usr/bin/env bash
# Rebuild the project renders: sculta (models) + jolteon (path tracing).
# The hero mountains come from terrain.py (numpy, scipy, pillow).
# SIZE=1440 gives sharper output (used for calli and georelief); default 960.
# Usage: SCULTA="node /path/to/sculta.mjs" ./3d/build.sh [name ...]
set -euo pipefail
cd "$(dirname "$0")/.."
SCULTA=${SCULTA:-sculta}
SIZE=${SIZE:-960}
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p public/renders
[ $# -gt 0 ] || set -- $(basename -s .sculta 3d/*.sculta)
for n in "$@"; do
  f="3d/$n.sculta"
  $SCULTA eval --strict --scene --out "$tmp/$n.glb" "$f" >/dev/null
  cat > "$tmp/$n.jolt" <<J
import("$tmp/$n.glb", as="hero")
env("studio_soft", ev=0.1)
area_light("key", size=(3,3), ev=4.6, temp=6500) | aim(hero, az=-60, el=48, dist=6)
area_light("rim", size=(1.5,3), ev=5.0, temp=6500) | aim(hero, az=130, el=30, dist=6)
camera(lens=70) | frame(hero, fill=0.84, az=${AZ:--28}, el=18)
render(engine="pt", res=($((SIZE * 3 / 2)),$((SIZE * 3 / 2))), spp=256, tone="agx", transparent=true, strict=false)
J
  jolteon eval --no-strict "$tmp/$n.jolt" --out "$tmp/$n.png"
  convert "$tmp/$n.png" -trim +repage -resize "$((SIZE * 15 / 16))x$((SIZE * 15 / 16))" -background none -gravity center -extent "${SIZE}x$SIZE" -quality 86 "public/renders/$n.webp"
done
