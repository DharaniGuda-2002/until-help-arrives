#!/usr/bin/env bash
# Starts a built backend container, checks its answers, and checks that it stops cleanly.
# Uses no real keys and makes no paid calls. Usage: scripts/check-container.sh <image>
set -euo pipefail
id=$(docker run -d -p 127.0.0.1::9090 -e PORT=9090 -e CLAUDE_MODEL=none -e ANTHROPIC_API_KEY=none "$1")
trap 'docker rm -f "$id" >/dev/null' EXIT
url="http://$(docker port "$id" 9090 | head -1)/api/v1"

for _ in $(seq 20); do curl -sf --noproxy '*' "$url/health" >/dev/null && break || sleep 0.5; done
curl -sf --noproxy '*' "$url/health" | grep -q '"ok"' || { echo "FAIL: health"; docker logs "$id"; exit 1; }
curl -sf --noproxy '*' "$url/knowledge/manifest" | grep -q '"checksum"' || { echo "FAIL: guides"; exit 1; }
[ "$(docker exec "$id" id -un)" = node ] || { echo "FAIL: runs as root"; exit 1; }
if docker exec "$id" find /app -not -path '*/node_modules/*' -name '.env*' | grep -q .; then
  echo "FAIL: contains a .env file"; exit 1
fi
docker stop -t 8 "$id" >/dev/null
[ "$(docker inspect -f '{{.State.ExitCode}}' "$id")" = 0 ] || { echo "FAIL: did not stop cleanly"; exit 1; }
echo "OK: container check passed"
