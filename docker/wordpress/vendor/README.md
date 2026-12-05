# Vendored WordPress dependencies

Production and staging image builds must not download plugins or translation packs from the public internet.

The ZIP files in this directory are generated from `plugins.lock` and `translations.lock` and must be committed to Git together with `SHA256SUMS`.

When a locked WordPress plugin/version or translation changes, run this on a machine with internet access:

```sh
./scripts/vendor-wordpress-deps.sh
```

Then review and commit the changed files under `docker/wordpress/vendor/`.
