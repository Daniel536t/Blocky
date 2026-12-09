#!/usr/bin/env bash
# Deploy BLOCK RUN to its own site on a boxd machine.
#
# Default: a shared machine. BLOCK RUN gets its own web root
# (/var/www/blockrun), its own nginx server block on a separate port, and its
# own subdomain proxy, so other sites on the machine stay untouched.
# With --dedicated the machine is yours alone: BLOCK RUN becomes the main site
# on port 80 and no subdomain proxy is needed.
#
# Usage:
#   BOXD=/path/to/boxd ./deploy/boxd/deploy.sh blockrun --dedicated
#   BOXD=/path/to/boxd ./deploy/boxd/deploy.sh astrix
#   BOXD=/path/to/boxd ./deploy/boxd/deploy.sh astrix --skip-build
#
# Environment:
#   BOXD           path to the boxd CLI (default: boxd on PATH)
#   BOXD_TOKEN     boxd API key, used by the CLI
#   KEEP_RELEASES  how many old releases to keep (default: 5)
set -euo pipefail

MACHINE="${1:-astrix}"
[ $# -gt 0 ] && shift

BOXD="${BOXD:-boxd}"
APP="blockrun"
PORT="${PORT:-8081}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
SKIP_BUILD=0
DEDICATED=0

for arg in "$@"; do
  case "$arg" in
    --skip-build) SKIP_BUILD=1 ;;
    --dedicated) DEDICATED=1; PORT=80 ;;
    --port=*) PORT="${arg#*=}" ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

case "$BOXD" in
  */*) [ -x "$BOXD" ] || { echo "boxd CLI not executable: $BOXD" >&2; exit 1; } ;;
  *) command -v "$BOXD" >/dev/null 2>&1 || { echo "boxd CLI not found. Set BOXD=/path/to/boxd" >&2; exit 1; } ;;
esac

if [ "$SKIP_BUILD" -eq 0 ]; then
  echo "==> Building"
  npm run build
fi
[ -f dist/index.html ] || { echo "dist/index.html is missing" >&2; exit 1; }

RELEASE="$(date -u +%Y%m%dT%H%M%SZ)-$(git rev-parse --short HEAD 2>/dev/null || echo local)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

tar -czf "$TMP/release.tgz" -C dist .

# Remote installer. Runs on the machine with sudo; keeps other sites intact.
cat > "$TMP/install.sh" <<'REMOTE'
#!/usr/bin/env bash
set -euo pipefail
PORT="$1"
RELEASE="$2"
KEEP="$3"
DEDICATED="$4"
APP="blockrun"
DIR="/var/www/$APP"
if [ "$DEDICATED" = "1" ]; then LISTEN="listen $PORT default_server;"; else LISTEN="listen $PORT;"; fi

sudo mkdir -p "$DIR/releases/$RELEASE"
sudo tar -xzf /tmp/blockrun-release.tgz -C "$DIR/releases/$RELEASE"
sudo chown -R www-data:www-data "$DIR/releases/$RELEASE"
sudo chmod -R a+rX "$DIR/releases/$RELEASE"
sudo ln -sfn "$DIR/releases/$RELEASE" "$DIR/current"

sudo tee "/etc/nginx/sites-available/$APP" >/dev/null <<CONF
# BLOCK RUN. Installed by deploy/boxd/deploy.sh. Served on port $PORT.
server {
    $LISTEN
    listen [::]:$PORT;
    server_name _;

    root $DIR/current;
    index index.html;

    gzip on;
    gzip_comp_level 6;
    gzip_min_length 1024;
    gzip_types text/css application/javascript application/json image/svg+xml;

    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable" always;
        add_header X-Content-Type-Options nosniff always;
        try_files \$uri =404;
    }

    location = /index.html {
        add_header Cache-Control "no-cache" always;
        add_header X-Content-Type-Options nosniff always;
    }

    location = /healthz {
        default_type text/plain;
        return 200 "ok\n";
    }

    location / {
        add_header Cache-Control "no-cache" always;
        add_header X-Content-Type-Options nosniff always;
        try_files \$uri \$uri/ /index.html;
    }
}
CONF

sudo ln -sfn "/etc/nginx/sites-available/$APP" "/etc/nginx/sites-enabled/$APP"
if [ "$DEDICATED" = "1" ]; then
  # The stock default site would take every request on this machine.
  sudo rm -f /etc/nginx/sites-enabled/default
fi
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

rm -f /tmp/blockrun-release.tgz
# Drop old releases, keeping the newest $KEEP (never removes "current").
ls -1dt "$DIR"/releases/*/ 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r sudo rm -rf

echo "release $RELEASE is live on port $PORT"
REMOTE

echo "==> Uploading release $RELEASE to $MACHINE"
"$BOXD" machine cp "$TMP/release.tgz" "$MACHINE:/tmp/blockrun-release.tgz"
"$BOXD" machine cp "$TMP/install.sh" "$MACHINE:/tmp/blockrun-install.sh"
"$BOXD" machine exec "$MACHINE" -- "bash /tmp/blockrun-install.sh $PORT $RELEASE $KEEP_RELEASES $DEDICATED"

if [ "$DEDICATED" = "0" ]; then
  echo "==> Checking the $APP subdomain proxy"
  if ! "$BOXD" machine proxy list --vm "$MACHINE" 2>/dev/null | grep -qE "^$APP[[:space:]]"; then
    "$BOXD" machine proxy add "$APP" --vm "$MACHINE" --port "$PORT"
  else
    echo "proxy $APP already exists"
  fi
fi

echo "==> Done"
