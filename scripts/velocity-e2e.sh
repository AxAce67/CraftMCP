#!/usr/bin/env bash
# Builds everything and runs the end-to-end test (e2e/velocity.e2e.mjs) against a real Velocity proxy,
# with a real Paper server behind it.
#   scripts/velocity-e2e.sh [velocity-version]   (default 3.5.1; JAVA=/path/to/java to pick a JDK,
#                                                 Velocity 4 needs Java 25)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^version=//p' "$ROOT/gradle.properties")" # build/libs may hold older jars too
VV="${1:-3.5.1}"
JAVA="${JAVA:-java}"
UA="CraftMCP-e2e"

(cd "$ROOT" && ./gradlew build --console=plain -q)
(cd "$ROOT/relay" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)

# the backend: Paper 1.21.11 with no plugins, only to answer pings
V=1.21.11
source "$ROOT/scripts/paper-jar.sh"
BACKEND="$DIR"
rm -rf "$BACKEND/world" "$BACKEND/world_nether" "$BACKEND/world_the_end" "$BACKEND/plugins" "$BACKEND/logs"
echo "eula=true" >"$BACKEND/eula.txt"
printf 'online-mode=false\nserver-port=25651\nview-distance=3\nsimulation-distance=3\nmotd=e2e backend\n' >"$BACKEND/server.properties"

# the proxy
PDIR="$ROOT/run/e2e/velocity-$VV"
mkdir -p "$PDIR"
if [ ! -f "$PDIR/velocity.jar" ]; then
  meta="$(curl -fsSL -A "$UA" "https://fill.papermc.io/v3/projects/velocity/versions/$VV/builds/latest")"
  url="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["url"])' <<<"$meta")"
  sha="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["checksums"]["sha256"])' <<<"$meta")"
  curl -fsSL -A "$UA" -o "$PDIR/velocity.jar.part" "$url"
  actual="$( (command -v sha256sum >/dev/null && sha256sum "$PDIR/velocity.jar.part" || shasum -a 256 "$PDIR/velocity.jar.part") | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || { echo "checksum mismatch"; exit 1; }
  mv "$PDIR/velocity.jar.part" "$PDIR/velocity.jar"
fi
rm -rf "$PDIR/plugins" "$PDIR/logs" "$PDIR/velocity.toml" "$PDIR/forwarding.secret" "$PDIR/relay.json"
mkdir -p "$PDIR/plugins/craftmcp" "$PDIR/plugins/demo"
cp "$ROOT"/plugin/velocity/build/libs/CraftMCP-Velocity-$VERSION.jar "$PDIR/plugins/"
printf 'motd: hello\ndatabase:\n  password: "hunter2"\n' >"$PDIR/plugins/demo/config.yml"
cat >"$PDIR/plugins/craftmcp/config.yml" <<YAML
relay:
  url: "ws://127.0.0.1:18788/agent"
  token: "e2e-agent-token-0123456789"
server-name: proxy
allowed-levels: [read, modify]
approval:
  timeout-seconds: 30
YAML
node "$ROOT/e2e/velocity.e2e.mjs" "$PDIR" "$BACKEND" "$JAVA"
