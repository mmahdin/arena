#!/bin/sh
set -eu

lock_file=${1:?translations lock file is required}
vendor_dir=${2:?translation vendor directory is required}
wordpress_root=${3:-/usr/src/wordpress}

extract_zip() {
    archive=$1
    destination=$2
    mkdir -p "$destination"
    php -r '
        $zip = new ZipArchive();
        if ($zip->open($argv[1]) !== true) {
            fwrite(STDERR, "Unable to open translation archive: {$argv[1]}\n");
            exit(1);
        }
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if ($name === false || str_contains($name, "../") || str_starts_with($name, "/")) {
                fwrite(STDERR, "Unsafe translation archive entry: {$name}\n");
                $zip->close();
                exit(1);
            }
        }
        if (!$zip->extractTo($argv[2])) {
            fwrite(STDERR, "Unable to extract translation archive: {$argv[1]}\n");
            $zip->close();
            exit(1);
        }
        $zip->close();
    ' "$archive" "$destination"
}

while IFS='|' read -r type slug version locale extra; do
    case "$type" in
        ''|'#'*) continue ;;
    esac

    if [ -z "$version" ] || [ -z "$locale" ] || [ -n "${extra:-}" ]; then
        echo "Invalid translation lock entry: ${type}|${slug}|${version}|${locale}${extra:+|$extra}" >&2
        exit 1
    fi

    case "$type" in
        core)
            archive="$vendor_dir/core-wordpress.${version}.${locale}.zip"
            destination="$wordpress_root/wp-content/languages"
            label="WordPress ${version} ${locale}"
            ;;
        plugin)
            if [ -z "$slug" ]; then
                echo "Plugin translation entry is missing a slug" >&2
                exit 1
            fi
            archive="$vendor_dir/plugin-${slug}.${version}.${locale}.zip"
            destination="$wordpress_root/wp-content/languages/plugins"
            label="${slug} ${version} ${locale}"
            ;;
        *)
            echo "Unknown translation type: $type" >&2
            exit 1
            ;;
    esac

    if [ ! -f "$archive" ]; then
        echo "Missing vendored translation archive: $archive" >&2
        echo "Run scripts/vendor-wordpress-deps.sh on a machine with internet access, then commit docker/wordpress/vendor." >&2
        exit 1
    fi

    echo "Installing vendored translation pack ${label}"
    extract_zip "$archive" "$destination"
done < "$lock_file"
