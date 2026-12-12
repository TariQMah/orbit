#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
app="$HOME/.local/opt/orbit-desktop"
bin="$HOME/.local/bin/orbit-desktop"
share="${XDG_DATA_HOME:-$HOME/.local/share}"
id=io.github.arthur_devv.Orbit
entry="$share/applications/$id.desktop"
icon="$share/icons/hicolor/256x256/apps/$id.png"
if [[ -e "$app" || -e "$bin" || -L "$bin" || -e "$entry" || -e "$icon" ]]; then
  echo "Orbit Desktop installation paths already exist. Close the app and move the previous installation aside before installing." >&2
  exit 1
fi
mkdir -p "$(dirname "$app")" "$(dirname "$bin")" "$(dirname "$entry")" "$(dirname "$icon")"
cp -a . "$app"
ln -s "$app/orbit-desktop" "$bin"
install -m644 resources/app/orbit.png "$icon"
# Quote the launcher path for desktop environments without ~/.local/bin on PATH.
while IFS= read -r line; do
  if [[ $line == Exec=* ]]; then
    printf 'Exec="%s"\n' "$bin"
  else
    printf '%s\n' "$line"
  fi
done < orbit.desktop > "$entry"
echo "Installed Orbit Desktop for this user."
