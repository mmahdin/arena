#!/bin/sh
set -eu

lock_file=${1:?plugins lock file is required}
vendor_dir=${2:?plugin vendor directory is required}
destination=${3:-/usr/src/wordpress/wp-content/plugins}

mkdir -p "$destination"

while IFS='|' read -r slug version extra; do
    case "$slug" in
        ''|'#'*) continue ;;
    esac

    if [ -z "$version" ] || [ -n "${extra:-}" ]; then
        echo "Invalid plugin lock entry: ${slug}|${version}${extra:+|$extra}" >&2
        exit 1
    fi

    archive="$vendor_dir/${slug}.${version}.zip"
    if [ ! -f "$archive" ]; then
        echo "Missing vendored plugin archive: $archive" >&2
        echo "Run scripts/vendor-wordpress-deps.sh on a machine with internet access, then commit docker/wordpress/vendor." >&2
        exit 1
    fi

    echo "Installing vendored WordPress plugin ${slug} ${version}"
    rm -rf "$destination/$slug"

    php -r '
        $archive = $argv[1];
        $destination = $argv[2];
        $slug = $argv[3];
        $zip = new ZipArchive();
        if ($zip->open($archive) !== true) {
            fwrite(STDERR, "Unable to open plugin archive: {$archive}\n");
            exit(1);
        }
        $prefix = $slug . "/";
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if ($name === false || (!str_starts_with($name, $prefix) && $name !== $slug)) {
                fwrite(STDERR, "Unexpected archive layout for {$slug}: {$name}\n");
                $zip->close();
                exit(1);
            }
            if (str_contains($name, "../") || str_starts_with($name, "/")) {
                fwrite(STDERR, "Unsafe archive entry for {$slug}: {$name}\n");
                $zip->close();
                exit(1);
            }
        }
        if (!$zip->extractTo($destination)) {
            fwrite(STDERR, "Unable to extract plugin archive: {$archive}\n");
            $zip->close();
            exit(1);
        }
        $zip->close();
    ' "$archive" "$destination" "$slug"

    if [ ! -d "$destination/$slug" ]; then
        echo "Plugin archive did not create expected directory: $destination/$slug" >&2
        exit 1
    fi
done < "$lock_file"
