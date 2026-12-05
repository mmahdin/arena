#!/bin/sh
set -eu

expected_version=${1:?expected WordPress version is required}
wordpress_root=${2:-/usr/src/wordpress}
build_dir=${3:-/tmp/ramona-wordpress-build}
vendor_dir="$build_dir/vendor"
checksum_file="$vendor_dir/SHA256SUMS"

actual_version=$(php -r 'require $argv[1] . "/wp-includes/version.php"; echo $wp_version;' "$wordpress_root")
if [ "$actual_version" != "$expected_version" ]; then
    echo "WordPress base image mismatch: expected ${expected_version}, got ${actual_version}" >&2
    exit 1
fi

if [ ! -f "$checksum_file" ]; then
    echo "Missing vendored dependency checksum file: $checksum_file" >&2
    echo "Run scripts/vendor-wordpress-deps.sh on a machine with internet access, then commit docker/wordpress/vendor." >&2
    exit 1
fi

(
    cd "$vendor_dir"
    sha256sum -c SHA256SUMS
)

# Keep the runtime dependency set identical to the existing Ramona image:
# no bundled default plugins/themes, only the explicitly locked dependencies.
find "$wordpress_root/wp-content/plugins" -mindepth 1 -maxdepth 1 ! -name index.php -exec rm -rf {} +
find "$wordpress_root/wp-content/themes" -mindepth 1 -maxdepth 1 ! -name index.php -exec rm -rf {} +
rm -rf "$wordpress_root/wp-content/languages"

"$build_dir/install-plugins.sh" \
    "$build_dir/plugins.lock" \
    "$vendor_dir/plugins" \
    "$wordpress_root/wp-content/plugins"

"$build_dir/install-translations.sh" \
    "$build_dir/translations.lock" \
    "$vendor_dir/translations" \
    "$wordpress_root"
