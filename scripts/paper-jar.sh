# Downloads Paper (or PROJECT=folia) $V into $DIR/paper.jar (checked against its SHA-256) unless it is already there.
# Expects ROOT, V and UA to be set.
PROJECT="${PROJECT:-paper}"
if [ "$PROJECT" = paper ]; then DIR="$ROOT/run/e2e/$V"; else DIR="$ROOT/run/e2e/$PROJECT-$V"; fi
mkdir -p "$DIR"
if [ ! -f "$DIR/paper.jar" ]; then
  meta="$(curl -fsSL -A "$UA" "https://fill.papermc.io/v3/projects/$PROJECT/versions/$V/builds/latest")"
  url="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["url"])' <<<"$meta")"
  sha="$(python3 -c 'import json,sys;print(json.load(sys.stdin)["downloads"]["server:default"]["checksums"]["sha256"])' <<<"$meta")"
  curl -fsSL -A "$UA" -o "$DIR/paper.jar.part" "$url"
  actual="$( (command -v sha256sum >/dev/null && sha256sum "$DIR/paper.jar.part" || shasum -a 256 "$DIR/paper.jar.part") | cut -d' ' -f1)"
  [ "$actual" = "$sha" ] || { echo "checksum mismatch"; exit 1; }
  mv "$DIR/paper.jar.part" "$DIR/paper.jar"
fi
