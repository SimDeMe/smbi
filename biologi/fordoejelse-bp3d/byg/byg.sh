#!/bin/sh
# Byg modellen igen:  sh byg.sh <sti til en kopi af github.com/anaba5is/anatomy-studio>
set -e
her=$(cd "$(dirname "$0")" && pwd)
ud=$(mktemp -d)
python3 -I "$her/byg.py" "$1" "$ud"
npx -y @gltf-transform/cli@4.5.1 optimize "$ud/raa.glb" "$her/../fordoejelse.glb" \
  --compress meshopt --join false --flatten false --instance false --palette false \
  --texture-compress false --simplify-error 0.0005
cp "$ud/forloeb.json" "$her/../"
rm -rf "$ud"
