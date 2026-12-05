# Ramona WordPress

This repository keeps only Ramona-owned WordPress code/configuration in Git. WordPress Core and third-party plugins are supplied by the Docker build; database state, uploads, caches and other runtime data stay outside source control.

## Repository layout

```text
.
├── docker/
│   ├── php/uploads.ini
│   └── wordpress/
│       ├── Dockerfile
│       ├── plugins.lock
│       ├── translations.lock
│       ├── install-plugins.sh
│       ├── install-translations.sh
│       └── prepare-wordpress.sh
├── scripts/hash-theme-assets.php
├── wordpress/
│   ├── .htaccess
│   └── wp-content/
│       ├── mu-plugins/disable-block-editor.php
│       └── themes/ramona/
├── Dockerfile
├── Dockerfile.prod
├── Dockerfile.Staging
└── docker-compose.yml
```

The previous `var-www-html/` tree is intentionally gone. WordPress Core is pinned to `7.0.4` to match the repository snapshot this refactor was based on. The existing PHP 8.4 runtime, Apache modules, Ramona `.htaccess`, classic-editor MU plugin, upload limits and production/staging asset hashing are preserved.

## Third-party dependencies

Third-party plugins are not committed to Git. Their current versions are pinned in `docker/wordpress/plugins.lock` and installed from the official WordPress plugin distribution during image build:

- Antispam Bee `2.11.12`
- Autoptimize `3.1.15.1`
- Post Type Switcher `4.0.1`
- Rank Math SEO `1.0.276`
- UpdraftPlus `1.26.6`
- WP-Parsidate `6.2.1`
- Smush `4.3.0`
- WP-Sweep `2.0.0`

Persian Core/plugin translations that existed in the old image are restored at build time through the official WordPress translation API. Build URLs are configurable with `WORDPRESS_PLUGIN_DOWNLOAD_BASE` and `WORDPRESS_TRANSLATION_API_BASE` so CI can use an internal mirror if direct WordPress.org access is unavailable.

## Local test

```bash
cp .env.example .env
docker compose build
docker compose up -d
```

Open `http://localhost:8080` by default. Database and WordPress runtime files live in Docker volumes. The Ramona theme, MU plugin and `.htaccess` are mounted read-only from the repository, so local tests exercise the same source files without committing WordPress Core or runtime data.

To reset the local environment completely:

```bash
docker compose down -v
```

## Production/staging notes

### Service page URLs

The published service pages are children of the `services` page. Their URLs are
`/services/facilitating-adoption-process/`, `/services/hosting-plan-process/`, and
`/services/online-adoption-consultation/`. Homepage buttons must include that
parent path. The root adoption URL `/facilitating-adoption-process` returns a
WordPress 404 even though the child page is published; changing Apache modules
or resaving permalinks does not correct the link's missing parent segment.

The theme buttons use these canonical paths. The Ramona rule before the generated
WordPress block in `wordpress/.htaccess` permanently redirects the old root
adoption URL, with or without a trailing slash, to its service page.

Deploy the updated theme and `.htaccess`, then clear any page/CDN caches. The
Dockerfiles copy both into `/usr/src/wordpress`; an existing persistent
`/var/www/html` or `wp-content` volume can keep older files. Verify the running
container's active theme files and `/var/www/html/.htaccess` contain the changes,
and update those deployed files if the volume masks the image contents. Keep
the persistent volumes. Verify the homepage adoption buttons point directly to
the service URL, that URL returns HTTP 200, and the old root URL returns HTTP 301
with `Location: /services/facilitating-adoption-process/` (possibly an absolute URL).

### PHP security update (2026-10-21)

Every Dockerfile requires PHP **8.4.27 or later within PHP 8.4**, addressing the
[October 21 PHP security advisory](https://www.php.net/). An older PHP image from
a registry mirror fails the build. `WORDPRESS_CORE_IMAGE` supplies only the
pinned WordPress 7.0.4 files from a separate build stage. `WORDPRESS_BASE_IMAGE`
supplies the fresh PHP/Apache runtime (`wordpress:php8.4-apache`, through the
environment's mirror). The runtime's bundled Core tree is replaced entirely
with the pinned files, and the existing build verifies `WORDPRESS_VERSION=7.0.4`.
No PHP binaries or libraries are copied from the old image. The `php8.4` image
tag does not identify the PHP patch version.

Build fresh application images from this directory:

```bash
docker build --pull --no-cache -f Dockerfile.Staging -t ramona-wordpress:php-security-staging .
docker run --rm --entrypoint php ramona-wordpress:php-security-staging -v
docker build --pull --no-cache -f Dockerfile.prod -t ramona-wordpress:php-security-production .
docker run --rm --entrypoint php ramona-wordpress:php-security-production -v
```

`build.sh` also uses `--pull --no-cache`. The shared GitLab CI component is
maintained outside this repository: configure its builder to refresh base images
as well. Both CI environments build their corresponding Dockerfile above.
If a mirror is stale, refresh it or supply a verified rebuilt base using
`--build-arg WORDPRESS_BASE_IMAGE=<image-reference>`. This runtime override can
use a newer WordPress image because Core is supplied independently by
`WORDPRESS_CORE_IMAGE`; keep the Core pin unless separately testing a WordPress
upgrade. Do not remove the PHP check to make a build pass.

Back up the database and uploads, deploy to staging, and test pages, admin login,
uploads and installed plugins before production. Publish a new application image
tag and run the existing deployment job. After rollout, run `php -v` in every
application pod and confirm PHP 8.4.27+ with no old pods still serving traffic.
Keep persistent data volumes during replacement. Updating WordPress in its
dashboard or PHP on the container host does not update the image's PHP runtime.

`build.sh` keeps the existing deployment entry points: staging builds `Dockerfile.Staging`, production builds `Dockerfile`. `Dockerfile.prod` remains equivalent to the production Dockerfile for compatibility.

The old committed `wp-config.php` is no longer source-controlled. Database configuration continues to come from the standard `WORDPRESS_*` environment variables supported by the official WordPress image. Production should also provide stable `WORDPRESS_AUTH_KEY`, `WORDPRESS_SECURE_AUTH_KEY`, `WORDPRESS_LOGGED_IN_KEY`, `WORDPRESS_NONCE_KEY` and the four corresponding `*_SALT` values through the deployment secret store; otherwise a newly-created container may generate different salts and invalidate existing login cookies.

This refactor does not migrate or rewrite the WordPress database and does not change uploads. Existing production/staging data remains external to the application image.
