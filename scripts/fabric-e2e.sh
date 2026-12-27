#!/usr/bin/env bash
# Builds the Fabric mod and runs the end-to-end test (e2e/fabric.e2e.mjs) against a real Fabric server.
#   scripts/fabric-e2e.sh [minecraft version, default 26.3]   (JAVA=/path/to/java to pick a JDK; 26.1 and later need Java 25)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^version=//p' "$ROOT/gradle.properties")" # build/libs may hold older jars too
MC="${1:-26.3}"
# The jar for this Minecraft: its folder is named after the newest version it runs on.
V="$(cd "$ROOT/plugin/fabric/versions" && { ls -d "$MC" 2>/dev/null || grep -lE "^runs_on=(.*,)?${MC//./\.}(,|$)" */gradle.properties | cut -d/ -f1; })"
[ -n "$V" ] || { echo "no Fabric build for $MC"; exit 1; }
PROPS="$ROOT/plugin/fabric/versions/$V/gradle.properties"
prop() { sed -n "s/^$1\.${MC//./\.}=//p" "$PROPS" | grep . || sed -n "s/^$1=//p" "$PROPS"; }
LOADER=0.20.1
INSTALLER=1.1.2
API="$(prop fabric_api)"
JAVA="${JAVA:-java}"
UA="CraftMCP-e2e"

(cd "$ROOT" && ./gradlew ":plugin:fabric-$V:build" --console=plain -q)
(cd "$ROOT/relay" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)

DIR="$ROOT/run/e2e/fabric-$MC"
mkdir -p "$DIR/mods"
if [ ! -f "$DIR/fabric-server.jar" ]; then
  curl -fsSL -A "$UA" -o "$DIR/fabric-server.jar" "https://meta.fabricmc.net/v2/versions/loader/$MC/$LOADER/$INSTALLER/server/jar"
fi
API_JAR="$DIR/fabric-api.jar"
if [ ! -f "$API_JAR" ]; then
  url="https://maven.fabricmc.net/net/fabricmc/fabric-api/fabric-api/${API/+/%2B}/fabric-api-${API/+/%2B}.jar"
  curl -fsSL -A "$UA" -o "$API_JAR.part" "$url"
  sha="$(curl -fsSL -A "$UA" "$url.sha256" | cut -d' ' -f1)"
  actual="$( (command -v sha256sum >/dev/null && sha256sum "$API_JAR.part" || shasum -a 256 "$API_JAR.part") | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || { echo "checksum mismatch for Fabric API"; exit 1; }
  mv "$API_JAR.part" "$API_JAR"
fi
rm -rf "$DIR/world" "$DIR/ops.json" "$DIR/banned-players.json" "$DIR/mods" "$DIR/config" "$DIR/logs" "$DIR/backups" "$DIR/relay.json"
mkdir -p "$DIR/mods" "$DIR/config/craftmcp" "$DIR/config/demo"
cp "$API_JAR" "$DIR/mods/"
cp "$ROOT"/plugin/fabric/versions/$V/build/libs/CraftMCP-Fabric-$VERSION+*.jar "$DIR/mods/"
echo "eula=true" >"$DIR/eula.txt"
printf 'online-mode=false\nserver-port=25652\nview-distance=3\nsimulation-distance=3\n' >"$DIR/server.properties"
printf 'motd: hello\ndatabase:\n  password: "hunter2"\n' >"$DIR/config/demo/config.yml"
cat >"$DIR/config/craftmcp/config.yml" <<YAML
relay:
  url: "ws://127.0.0.1:18787/agent"
  token: "e2e-agent-token-0123456789"
server-name: e2e
allowed-levels: [read, modify]
approval:
  timeout-seconds: 30
YAML
MC="$MC" node "$ROOT/e2e/mod.e2e.mjs" fabric "$DIR" "$JAVA" -jar fabric-server.jar
