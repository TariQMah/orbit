#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=45.7.0
archive="electron-v$version-linux-x64.zip"
digest=12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d
mkdir -p artifacts
if [[ ! -f artifacts/$archive ]]; then
  curl --retry 3 -fsSL "https://github.com/electron/electron/releases/download/v$version/$archive" -o "artifacts/$archive.part"
  mv "artifacts/$archive.part" "artifacts/$archive"
fi
echo "$digest  artifacts/$archive" | sha256sum -c -
stage=$(mktemp -d artifacts/build.XXXXXXXX)
trap 'rm -rf -- "$stage"' EXIT
out="$stage/Orbit"
unzip -q "artifacts/$archive" -d "$out"
mv "$out/electron" "$out/orbit-desktop"
rm -f "$out/resources/default_app.asar"
app="$out/resources/app"
mkdir -p "$app"
cp -R dist "$app/web"
cp desktop/main.cjs "$app"
cp desktop/install.sh desktop/orbit.desktop "$out"
cp LICENSE "$out/LICENSE-Orbit.txt"
cp assets/icon.svg "$out/orbit.svg"
rsvg-convert -w 256 -h 256 assets/icon.svg -o "$app/orbit.png"
node -p 'JSON.stringify({name:"orbit-desktop",productName:"Orbit Desktop",version:require("./package.json").version,main:"main.cjs",license:"MIT"})' > "$app/package.json"
tar --owner=0 --group=0 --numeric-owner -C "$stage" -czf "artifacts/orbit-$(node -p 'require("./package.json").version')-linux-x64.tar.gz" Orbit
