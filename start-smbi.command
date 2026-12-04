#!/bin/bash
# Dobbeltklik for at se smbi.dk lokalt i browseren.
# Stop serveren med Ctrl+C, eller luk Terminal-vinduet.
cd "$(dirname "$0")" || exit 1
PORT=8777
URL="http://localhost:$PORT/"

# Kører der allerede en server på porten, åbnes siden bare.
if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Der kører allerede en server på port $PORT — åbner $URL"
  open "$URL"
  exit 0
fi

echo "smbi.dk lokalt: $URL"
echo "Stop med Ctrl+C."

# Åbn browseren, så snart serveren svarer.
( for _ in {1..50}; do
    curl -s -o /dev/null "$URL" && { open "$URL"; break; }
    sleep 0.1
  done ) &

exec python3 -m http.server $PORT --bind 127.0.0.1
