#!/usr/bin/env bash
# Sprite sheet of the helicopter that circles GeoRelief: 72 headings, 5 degrees
# apart, 8 per row, rotor hub always at the same spot in the cell. Keep FRAMES
# and COLUMNS in step with src/components/Projects/ReliefFlight.jsx.
# Usage: SCULTA="node /path/to/sculta.mjs" ./3d/helicopter.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SCULTA=${SCULTA:-sculta}
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
$SCULTA eval --strict --scene --out "$tmp/heli.glb" 3d/parts/helicopter.sculta >/dev/null
for i in $(seq -w 0 71); do
  cat > "$tmp/f.jolt" <<J
import("$tmp/heli.glb", as="hero") | rot(0,0,$((10#$i * 5)))
env("studio_soft", ev=0.4)
area_light("key", size=(3,3), ev=4.8, temp=6500) | aim(hero, az=-60, el=48, dist=6)
area_light("rim", size=(1.5,3), ev=5.0, temp=6500) | aim(hero, az=130, el=30, dist=6)
camera(lens=88, pos=(0,-8.559,2.431), target=(0,0,-0.35))
render(engine="pt", res=(480,480), spp=160, tone="agx", transparent=true, strict=false)
J
  jolteon eval --no-strict "$tmp/f.jolt" --out "$tmp/f$i.png" >/dev/null
done
montage "$tmp"/f??.png -background none -geometry 240x240+0+0 -tile 8x "$tmp/sheet.png"
convert "$tmp/sheet.png" -quality 84 public/renders/helicopter.webp
