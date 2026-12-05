#!/bin/sh
set -eu

repo_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
wordpress_dir="$repo_root/docker/wordpress"
plugin_lock="$wordpress_dir/plugins.lock"
translation_lock="$wordpress_dir/translations.lock"
vendor_dir="$wordpress_dir/vendor"
plugin_dir="$vendor_dir/plugins"
translation_dir="$vendor_dir/translations"

for command in curl python3 sha256sum; do
    if ! command -v "$command" >/dev/null 2>&1; then
        echo "Required command not found: $command" >&2
        exit 1
    fi
done

mkdir -p "$plugin_dir" "$translation_dir"

# Remove old archives first so SHA256SUMS describes exactly what the lock files require.
find "$plugin_dir" -maxdepth 1 -type f -name '*.zip' -delete
find "$translation_dir" -maxdepth 1 -type f -name '*.zip' -delete

download() {
    url=$1
    output=$2
    tmp="${output}.tmp"
    echo "Downloading $url"
    curl -fL --retry 3 --retry-all-errors --connect-timeout 20 "$url" -o "$tmp"
    mv "$tmp" "$output"
}

while IFS='|' read -r slug version extra; do
    case "$slug" in
        ''|'#'*) continue ;;
    esac

    if [ -z "$version" ] || [ -n "${extra:-}" ]; then
        echo "Invalid plugin lock entry: ${slug}|${version}${extra:+|$extra}" >&2
        exit 1
    fi

    archive="$plugin_dir/${slug}.${version}.zip"
    download "https://downloads.wordpress.org/plugin/${slug}.${version}.zip" "$archive"
done < "$plugin_lock"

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
            endpoint="https://api.wordpress.org/translations/core/1.0/?version=${version}"
            archive="$translation_dir/core-wordpress.${version}.${locale}.zip"
            ;;
        plugin)
            if [ -z "$slug" ]; then
                echo "Plugin translation entry is missing a slug" >&2
                exit 1
            fi
            endpoint="https://api.wordpress.org/translations/plugins/1.0/?slug=${slug}&version=${version}"
            archive="$translation_dir/plugin-${slug}.${version}.${locale}.zip"
            ;;
        *)
            echo "Unknown translation type: $type" >&2
            exit 1
            ;;
    esac

    response=$(mktemp)
    trap 'rm -f "$response"' EXIT HUP INT TERM
    download "$endpoint" "$response"

    package_url=$(python3 - "$response" "$locale" <<'PY'
import json
import sys

with open(sys.argv[1], encoding="utf-8") as fh:
    data = json.load(fh)

for translation in data.get("translations", []):
    if translation.get("language") == sys.argv[2] and translation.get("package"):
        print(translation["package"])
        raise SystemExit(0)

raise SystemExit(3)
PY
    ) || {
        echo "No ${locale} translation package found for ${type} ${slug:-WordPress} ${version}" >&2
        exit 1
    }

    rm -f "$response"
    trap - EXIT HUP INT TERM
    download "$package_url" "$archive"
done < "$translation_lock"

(
    cd "$vendor_dir"
    find plugins translations -type f -name '*.zip' -print0 \
        | sort -z \
        | xargs -0 sha256sum > SHA256SUMS
)

echo "Vendored WordPress dependencies are ready in docker/wordpress/vendor."
echo "Commit that directory together with the lock files."
