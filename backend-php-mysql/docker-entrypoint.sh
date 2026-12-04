#!/bin/sh
set -eu

fail() {
    printf '[entrypoint ERROR] %s\n' "$1" >&2
    exit 1
}

# Entrypoint runs as root strictly during boot for Apache port setup & bounded uploads dir initialization
if [ "$(id -u)" -ne 0 ]; then
    fail "Container entrypoint must start as root to configure Apache and /var/www/html/uploads ownership (do not override container UID)."
fi

id -u www-data >/dev/null 2>&1 \
    || fail "Required Apache runtime user 'www-data' does not exist."

# Validate runtime PORT (Railway injects dynamic PORT; default to 80 locally)
PORT="${PORT:-80}"
case "$PORT" in
    ''|*[!0-9]*)
        fail "Invalid PORT value '$PORT': expected digits only."
        ;;
esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
    fail "Invalid PORT value '$PORT': must be between 1 and 65535."
fi

PORTS_CONF="/etc/apache2/ports.conf"
VHOST_CONF="/etc/apache2/sites-available/000-default.conf"
[ -w "$PORTS_CONF" ] || fail "Apache ports configuration is not writable: $PORTS_CONF"
[ -w "$VHOST_CONF" ] || fail "Apache VirtualHost configuration is not writable: $VHOST_CONF"

sed -ri "s/^Listen [0-9]+$/Listen ${PORT}/" "$PORTS_CONF" \
    || fail "Failed to update Listen port in $PORTS_CONF"
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/" "$VHOST_CONF" \
    || fail "Failed to update VirtualHost port in $VHOST_CONF"

# Bounded directory initialization (O(1) on uploads root + 9 category dirs; never recurses into media files)
ensure_upload_dir() {
    dir="$1"
    if [ ! -d "$dir" ]; then
        mkdir -p "$dir" || fail "Failed to create upload directory: $dir"
    fi
    if [ -n "$(find "$dir" -maxdepth 0 \( ! -user www-data -o ! -group www-data \))" ]; then
        chown www-data:www-data "$dir" || fail "Failed to set www-data:www-data ownership on $dir"
    fi
    chmod 755 "$dir" || fail "Failed to set mode 755 on $dir"

    [ -d "$dir" ] || fail "Upload directory missing after initialization: $dir"
    if [ -n "$(find "$dir" -maxdepth 0 \( ! -user www-data -o ! -group www-data \))" ]; then
        fail "Upload directory is not owned by www-data:www-data: $dir"
    fi
    if [ -n "$(find "$dir" -maxdepth 0 ! -perm -700)" ]; then
        fail "Upload directory does not grant owner (www-data) rwx permissions: $dir"
    fi
}

UPLOADS_ROOT="/var/www/html/uploads"
ensure_upload_dir "$UPLOADS_ROOT"

for subdir in announcements events gallery initiatives officials pages reports schemes videos; do
    ensure_upload_dir "$UPLOADS_ROOT/$subdir"
done

exec "$@"
