#!/usr/bin/env bash
# Build the frontend locally and replace the live files on the Parspack server.
#
#   ./deploy.sh              test, build, upload, swap (asks for confirmation)
#   ./deploy.sh -y           same, without the confirmation prompt
#   ./deploy.sh --rollback   put the most recent backup back live
#
# How the swap works (on the server):
#   1. the new build is uploaded to  /var/www/theia.new-<time>
#   2. the live folder is renamed to /var/www/theia.bak-<time>
#   3. the new folder is renamed to  /var/www/theia
# Only the newest $DEPLOY_KEEP backups are kept. nginx needs no reload.
#
# Overrides: DEPLOY_HOST (root@188.212.96.110), DEPLOY_DIR (/var/www/theia),
#            DEPLOY_KEEP (3), DEPLOY_KEYCLOAK_ORIGIN (https://auth.theia.chat)
set -euo pipefail

HOST="${DEPLOY_HOST:-root@188.212.96.110}"
DIR="${DEPLOY_DIR:-/var/www/theia}"
KEEP="${DEPLOY_KEEP:-3}"
STAMP="$(date +%Y%m%d-%H%M%S)"

die() { printf '\n✗ %s\n' "$*" >&2; exit 1; }
step() { printf '\n▶ %s\n' "$*"; }

# Guard rails: the remote side renames and deletes folders under $DIR.
[[ "$DIR" =~ ^/var/www/[A-Za-z0-9._-]+$ ]] || die "DEPLOY_DIR must look like /var/www/<name> (got: $DIR)"
[[ "$KEEP" =~ ^[1-9][0-9]*$ ]] || die "DEPLOY_KEEP must be a positive number (got: $KEEP)"

MODE=deploy
ASSUME_YES=0
for arg in "$@"; do
  case "$arg" in
    -y|--yes) ASSUME_YES=1 ;;
    --rollback) MODE=rollback ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) die "unknown option: $arg" ;;
  esac
done

cd "$(dirname "$0")"

# One SSH connection for the whole run, so the password is asked only once.
CTL="${TMPDIR:-/tmp}/theia-deploy-$$.sock"
SSH=(ssh -o ControlMaster=auto -o "ControlPath=$CTL" -o ControlPersist=120)
cleanup() { ssh -o "ControlPath=$CTL" -O exit "$HOST" >/dev/null 2>&1 || true; }
trap cleanup EXIT

confirm() {
  [[ "$ASSUME_YES" == 1 ]] && return 0
  read -r -p "$1 [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || die "cancelled"
}

smoke_test() {
  step "Checking the live sites"
  local ok=1
  local landing_page
  if landing_page=$(curl -fsS --max-time 15 "https://theia.chat/") && [[ "$landing_page" == *'<title>تیا |'* ]]; then
    echo "  ✓ https://theia.chat/ shows the landing page"
  else
    echo "  ✗ https://theia.chat/ does not show the landing page"; ok=0
  fi
  if curl -fsS --max-time 15 -o /dev/null "https://app.theia.chat/"; then
    echo "  ✓ https://app.theia.chat/ responds"
  else
    echo "  ✗ https://app.theia.chat/ does not respond"; ok=0
  fi
  [[ "$ok" == 1 ]] || printf '\n  Something looks wrong. To undo: ./deploy.sh --rollback\n'
}

if [[ "$MODE" == rollback ]]; then
  confirm "Restore the latest backup of $DIR on $HOST?"
  step "Restoring the latest backup"
  "${SSH[@]}" "$HOST" bash -s -- "$DIR" "$STAMP" "$KEEP" <<'REMOTE'
set -euo pipefail
dir=$1; stamp=$2; keep=$3
latest=$(ls -1d "$dir".bak-* 2>/dev/null | sort -r | head -n 1 || true)
[ -n "$latest" ] || { echo "no backup found next to $dir" >&2; exit 1; }
[ -d "$dir" ] && mv "$dir" "$dir.rolledback-$stamp"
mv "$latest" "$dir"
echo "  restored $latest"
ls -1d "$dir".rolledback-* 2>/dev/null | sort -r | tail -n +"$((keep + 1))" | xargs -r rm -rf -- || true
REMOTE
  smoke_test
  exit 0
fi

confirm "Build and deploy to $HOST:$DIR?"

step "Running tests"
npm test --silent || die "tests failed; nothing was uploaded"
echo "  ✓ tests passed"

step "Building"
VITE_KEYCLOAK_ORIGIN="${DEPLOY_KEYCLOAK_ORIGIN:-https://auth.theia.chat}" npm run build --silent || die "build failed; nothing was uploaded"
[[ -f dist/index.html && -f dist/landing.html ]] || die "dist/ is missing index.html or landing.html"
echo "  ✓ dist/ is ready"

step "Uploading to $HOST (enter the server password if asked)"
tar -C dist --owner=0 --group=0 -czf - . \
  | "${SSH[@]}" "$HOST" "rm -rf '$DIR'.new-* && mkdir -p '$DIR.new-$STAMP' && tar --no-same-owner -xzf - -C '$DIR.new-$STAMP'"
echo "  ✓ uploaded to $DIR.new-$STAMP"

step "Replacing the live files"
"${SSH[@]}" "$HOST" bash -s -- "$DIR" "$STAMP" "$KEEP" <<'REMOTE'
set -euo pipefail
dir=$1; stamp=$2; keep=$3
new="$dir.new-$stamp"; bak="$dir.bak-$stamp"
[ -f "$new/index.html" ] && [ -f "$new/landing.html" ] || { echo "upload is incomplete" >&2; exit 1; }
chmod -R u=rwX,go=rX "$new"
[ -d "$dir" ] && mv "$dir" "$bak"
mv "$new" "$dir"
echo "  ✓ live: $dir"
[ -d "$bak" ] && echo "  ✓ backup: $bak"
ls -1d "$dir".bak-* 2>/dev/null | sort -r | tail -n +"$((keep + 1))" | xargs -r rm -rf -- || true
REMOTE

smoke_test
printf '\nDone. Hard-refresh the browser (Ctrl+Shift+R) to see the new version.\n'
