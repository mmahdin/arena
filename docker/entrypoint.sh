#!/bin/sh
set -eu

# Override API_UPSTREAM with the backend's private Service URL when necessary.
: "${API_UPSTREAM:=http://ai-therapist-backend-service.ramona.svc.cluster.local:80}"
: "${NGINX_RESOLVER:=$(awk '/^nameserver / { print $2; exit }' /etc/resolv.conf)}"
# Pin the public scheme when TLS terminates at the staging Gateway. Do not
# forward a browser-supplied X-Forwarded-Proto into the BFF trust boundary.
: "${PUBLIC_SCHEME:=http}"
case "$PUBLIC_SCHEME" in http|https) ;; *) echo 'PUBLIC_SCHEME must be http or https' >&2; exit 1 ;; esac
export API_UPSTREAM NGINX_RESOLVER PUBLIC_SCHEME

# Preserve Nginx variables such as $uri, $request_uri and $http_host.
envsubst '${API_UPSTREAM} ${NGINX_RESOLVER} ${PUBLIC_SCHEME}' \
    < /etc/nginx/templates/default.conf.template \
    > /etc/nginx/http.d/default.conf

exec "$@"
