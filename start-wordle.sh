#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-5173}"
cd "$(dirname "$0")"

printf '\n'
printf '\033[36mWordle local server\033[0m\n'
printf '\033[36m===========================\033[0m\n'
printf 'Operating system: macOS/Linux\n'
printf 'Serving folder: %s\n\n' "$(pwd)"

ip=""
if command -v ip >/dev/null 2>&1; then
  ip="$(ip route get 1.1.1.1 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i=="src") {print $(i+1); exit}}' || true)"
fi
if [ -z "$ip" ] && command -v ifconfig >/dev/null 2>&1; then
  ip="$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" {print $2; exit}' || true)"
fi
if [ -z "$ip" ] && command -v hostname >/dev/null 2>&1; then
  ip="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
fi

printf '\033[33mOpen on this computer:\033[0m\n'
printf '  http://localhost:%s\n' "$PORT"
if [ -n "$ip" ]; then
  printf '\n\033[33mOpen on phones/tablets connected to the same network:\033[0m\n'
  printf '  http://%s:%s\n' "$ip" "$PORT"
else
  printf '\n\033[33mCould not auto-detect your LAN IP.\033[0m\n'
  printf 'macOS: System Settings → Wi‑Fi/Ethernet → Details → IP Address\n'
  printf 'Linux: run `ip addr` or `hostname -I`\n'
  printf 'Then open: http://YOUR-IP-ADDRESS:%s\n' "$PORT"
fi
printf '\nLeave this Terminal window open while playing. Press Ctrl+C to stop.\n\n'

if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT" --bind 0.0.0.0
elif command -v python >/dev/null 2>&1; then
  exec python -m http.server "$PORT" --bind 0.0.0.0
elif command -v npx >/dev/null 2>&1; then
  exec npx --yes http-server . -p "$PORT" -a 0.0.0.0 -c-1
else
  printf '\033[31mNo Python or Node.js command was found.\033[0m\n' >&2
  printf 'Install Python 3 from https://www.python.org/downloads/ or install Node.js from https://nodejs.org/ and try again.\n' >&2
  exit 1
fi
