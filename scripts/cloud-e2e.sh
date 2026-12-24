#!/usr/bin/env bash
# End-to-end test of the hosted relay (e2e/cloud.e2e.mjs): PostgreSQL in Docker, the relay in cloud mode,
# and a real Paper server paired with /craftmcp pair.
#   scripts/cloud-e2e.sh [paper-version]   (default 1.21.11; JAVA=/path/to/java to pick a JDK)
# Set CRAFTMCP_TEST_DATABASE_URL to use an existing empty database instead of Docker.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^version=//p' "$ROOT/gradle.properties")" # build/libs may hold older jars too
V="${1:-1.21.11}"
JAVA="${JAVA:-java}"
UA="CraftMCP-e2e"

(cd "$ROOT" && ./gradlew build --console=plain -q)
(cd "$ROOT/relay" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)

PG=craftmcp-e2e-postgres
if [ -z "${CRAFTMCP_TEST_DATABASE_URL:-}" ]; then
  cleanup() { docker rm -f "$PG" >/dev/null 2>&1 || true; }
  trap cleanup EXIT
  cleanup
  docker run -d --name "$PG" -p 127.0.0.1:55434:5432 -e POSTGRES_PASSWORD=test -e POSTGRES_DB=craftmcp postgres:17 >/dev/null
  for _ in $(seq 1 60); do docker exec "$PG" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
  sleep 1
  export CRAFTMCP_TEST_DATABASE_URL=postgres://postgres:test@127.0.0.1:55434/craftmcp
fi

source "$ROOT/scripts/paper-jar.sh"
DIR="$ROOT/run/e2e/cloud-$V"
mkdir -p "$DIR"
cp "$ROOT/run/e2e/$V/paper.jar" "$DIR/paper.jar"
rm -rf "$DIR/world" "$DIR/world_nether" "$DIR/world_the_end" "$DIR/plugins" "$DIR/logs"
mkdir -p "$DIR/plugins/CraftMCP"
cp "$ROOT"/plugin/paper/build/libs/CraftMCP-Paper-$VERSION.jar "$DIR/plugins/"
echo "eula=true" >"$DIR/eula.txt"
printf 'online-mode=false\nwhite-list=false\nserver-port=25651\nview-distance=3\nsimulation-distance=3\n' >"$DIR/server.properties"
cat >"$DIR/plugins/CraftMCP/config.yml" <<YAML
relay:
  url: "ws://127.0.0.1:18788/agent"
  token: ""
server-name: lobby
mode: auto
approval:
  timeout-seconds: 30
YAML
node "$ROOT/e2e/cloud.e2e.mjs" "$DIR" "$JAVA"
