# Preserve the pinned Core files while updating the PHP/Apache runtime independently.
ARG WORDPRESS_CORE_IMAGE=hub.alibaba.ir/hubproxy/library/wordpress:7.0.4-php8.4-apache
ARG WORDPRESS_BASE_IMAGE=hub.alibaba.ir/hubproxy/library/wordpress:php8.4-apache
FROM ${WORDPRESS_CORE_IMAGE} AS wordpress-core
FROM ${WORDPRESS_BASE_IMAGE}

# Reject stale mirror images containing the PHP vulnerabilities fixed on 2026-10-21.
RUN php -r 'if (PHP_MAJOR_VERSION !== 8 || PHP_MINOR_VERSION !== 4 || version_compare(PHP_VERSION, "8.4.27", "<")) { fwrite(STDERR, "PHP 8.4.27+ required within PHP 8.4; got " . PHP_VERSION . "\n"); exit(1); }'

# Replace the entire bundled Core tree so versions cannot be mixed.
RUN rm -rf /usr/src/wordpress
COPY --from=wordpress-core /usr/src/wordpress /usr/src/wordpress

ARG WORDPRESS_VERSION=7.0.4

COPY docker/php/uploads.ini /usr/local/etc/php/conf.d/uploads.ini
COPY docker/wordpress /tmp/ramona-wordpress-build

RUN /tmp/ramona-wordpress-build/prepare-wordpress.sh \
        "$WORDPRESS_VERSION" \
        /usr/src/wordpress \
        /tmp/ramona-wordpress-build \
    && rm -rf /tmp/ramona-wordpress-build

COPY --chown=www-data:www-data wordpress/.htaccess /usr/src/wordpress/.htaccess
COPY --chown=www-data:www-data wordpress/wp-content/themes/ramona /usr/src/wordpress/wp-content/themes/ramona
COPY --chown=www-data:www-data wordpress/wp-content/mu-plugins/disable-block-editor.php /usr/src/wordpress/wp-content/mu-plugins/disable-block-editor.php
COPY scripts/hash-theme-assets.php /usr/local/bin/hash-theme-assets.php

RUN php /usr/local/bin/hash-theme-assets.php /usr/src/wordpress/wp-content/themes/ramona \
    && rm /usr/local/bin/hash-theme-assets.php \
    && a2enmod expires headers rewrite \
    && printf 'ServerName ramonafamily.ir\nSetEnv HTTPS on\n' > /etc/apache2/conf-available/ramona-runtime.conf \
    && a2enconf ramona-runtime
