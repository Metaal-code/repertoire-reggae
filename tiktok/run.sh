#!/usr/bin/env bash
# Short TikTok quotidien : bash tiktok/run.sh [YYYY-MM-DD]  (depuis la racine du dépôt)
# Sortie : tiktok_out/short.mp4 + tiktok_out/legende.txt + tiktok_out/info.json
set -euo pipefail
cd "$(dirname "$0")/.."
DAY="${1:-$(TZ=Europe/Paris date +%F)}"
OUT="${OUT:-$PWD/../tiktok_out}"
INFO=$(python3 tiktok/daily_artist.py . "$DAY")
SLUG=$(python3 -c 'import json,sys;print(json.loads(sys.argv[1])["slug"])' "$INFO")
python3 -m http.server 8765 >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT
sleep 1
python3 tiktok/make_short.py . "$SLUG" "$DAY" "$OUT" > "$OUT.json" 2>/dev/null || python3 tiktok/make_short.py . "$SLUG" "$DAY" "$OUT"
mkdir -p "$OUT"; mv -f "$OUT.json" "$OUT/info.json" 2>/dev/null || true
cat "$OUT/info.json"
