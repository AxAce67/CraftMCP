#!/usr/bin/env bash
# Builds everything and runs the end-to-end test (e2e/paper.e2e.mjs) against a real Paper server.
#   scripts/e2e.sh [paper-version]   (default 1.21.11; JAVA=/path/to/java to pick a JDK)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
V="${1:-1.21.11}"
JAVA="${JAVA:-java}"
UA="CraftMCP-e2e"

(cd "$ROOT" && ./gradlew build --console=plain -q)
(cd "$ROOT/relay" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)

DIR="$ROOT/run/e2e/$V"
mkdir -p "$DIR"
if [ ! -f "$DIR/paper.jar" ]; then
  meta="$(curl -fsSL -A "$UA" "https://fill.papermc.io/v3/projects/paper/versions/$V/builds/latest")"
  url="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["url"])' <<<"$meta")"
  sha="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["checksums"]["sha256"])' <<<"$meta")"
  curl -fsSL -A "$UA" -o "$DIR/paper.jar.part" "$url"
  actual="$( (command -v sha256sum >/dev/null && sha256sum "$DIR/paper.jar.part" || shasum -a 256 "$DIR/paper.jar.part") | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || { echo "checksum mismatch"; exit 1; }
  mv "$DIR/paper.jar.part" "$DIR/paper.jar"
fi
rm -rf "$DIR/world" "$DIR/world_nether" "$DIR/world_the_end" "$DIR/plugins" "$DIR/logs" "$DIR/relay.json"
mkdir -p "$DIR/plugins/CraftMCP" "$DIR/plugins/Demo"
cp "$ROOT"/plugin/paper/build/libs/CraftMCP-Paper-*.jar "$DIR/plugins/"
echo "eula=true" >"$DIR/eula.txt"
printf 'online-mode=false\nserver-port=25650\nview-distance=3\nsimulation-distance=3\n' >"$DIR/server.properties"
printf 'motd: hello\ndatabase:\n  password: "hunter2"\n' >"$DIR/plugins/Demo/config.yml"
cat >"$DIR/plugins/CraftMCP/config.yml" <<YAML
relay:
  url: "ws://127.0.0.1:18787/agent"
  token: "e2e-agent-token-0123456789"
server-name: e2e
allowed-levels: [read, modify]
approval:
  timeout-seconds: 30
YAML
node "$ROOT/e2e/paper.e2e.mjs" "$DIR" "$JAVA"
