#!/usr/bin/env bash
# Builds the NeoForge mod and runs the end-to-end test (e2e/mod.e2e.mjs) against a real NeoForge server.
#   scripts/neoforge-e2e.sh [minecraft version, default 26.3]   (JAVA=/path/to/java to pick a JDK; 26.1 and later need Java 25)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^version=//p' "$ROOT/gradle.properties")" # build/libs may hold older jars too
MC="${1:-26.3}"
# The jar for this Minecraft: its folder is named after the newest version it runs on.
V="$(cd "$ROOT/plugin/neoforge/versions" && { ls -d "$MC" 2>/dev/null || grep -lE "^runs_on=(.*,)?${MC//./\.}(,|$)" */gradle.properties | cut -d/ -f1; })"
[ -n "$V" ] || { echo "no NeoForge build for $MC"; exit 1; }
PROPS="$ROOT/plugin/neoforge/versions/$V/gradle.properties"
prop() { sed -n "s/^$1\.${MC//./\.}=//p" "$PROPS" | grep . || sed -n "s/^$1=//p" "$PROPS"; }
NEOFORGE="$(prop neoforge)"
JAVA="${JAVA:-java}"
UA="CraftMCP-e2e"

(cd "$ROOT" && ./gradlew ":plugin:neoforge-$V:build" --console=plain -q)
(cd "$ROOT/relay" && pnpm install --frozen-lockfile >/dev/null && pnpm build >/dev/null)

DIR="$ROOT/run/e2e/neoforge-$MC"
mkdir -p "$DIR"
ARGS="libraries/net/neoforged/neoforge/$NEOFORGE/unix_args.txt"
if [ ! -f "$DIR/$ARGS" ]; then
  url="https://maven.neoforged.net/releases/net/neoforged/neoforge/$NEOFORGE/neoforge-$NEOFORGE-installer.jar"
  INSTALLER="$DIR/installer.jar"
  curl -fsSL -A "$UA" -o "$INSTALLER" "$url"
  sha="$(curl -fsSL -A "$UA" "$url.sha256" | cut -d' ' -f1)"
  actual="$( (command -v sha256sum >/dev/null && sha256sum "$INSTALLER" || shasum -a 256 "$INSTALLER") | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || { echo "checksum mismatch for the NeoForge installer"; exit 1; }
  (cd "$DIR" && "$JAVA" -jar installer.jar --install-server . >/dev/null)
  rm -f "$INSTALLER" "$DIR/installer.jar.log"
fi
rm -rf "$DIR/world" "$DIR/ops.json" "$DIR/banned-players.json" "$DIR/mods" "$DIR/config" "$DIR/logs" "$DIR/backups" "$DIR/relay.json"
mkdir -p "$DIR/mods" "$DIR/config/craftmcp" "$DIR/config/demo"
cp "$ROOT"/plugin/neoforge/versions/$V/build/libs/CraftMCP-NeoForge-$VERSION+*.jar "$DIR/mods/"
echo "eula=true" >"$DIR/eula.txt"
printf 'online-mode=false\nserver-port=25653\nview-distance=3\nsimulation-distance=3\n' >"$DIR/server.properties"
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
MC="$MC" node "$ROOT/e2e/mod.e2e.mjs" neoforge "$DIR" "$JAVA" "@$ARGS"
