#!/bin/sh
set -eu
json_escape() {
  printf '%s' "$1" | sed ':a; N; $!ba; s/\\/\\\\/g; s/"/\\"/g; s/</\\u003c/g; s/>/\\u003e/g; s/\&/\\u0026/g; s/\n/\\n/g; s/\r/\\r/g'
}

VITE_JITSI_SERVER=$(json_escape "${VITE_JITSI_SERVER:-same-origin}")
VITE_API_BASE_URL=$(json_escape "${VITE_API_BASE_URL:-}")
VITE_API_PREFIX=$(json_escape "${VITE_API_PREFIX:-/mapi}")
VITE_DESKTOP_PROTOCOL=$(json_escape "${VITE_DESKTOP_PROTOCOL:-cloudmeet}")
case "${VITE_PREJOIN_ENABLED:-false}" in true) VITE_PREJOIN_ENABLED=true ;; *) VITE_PREJOIN_ENABLED=false ;; esac
export VITE_JITSI_SERVER VITE_API_BASE_URL VITE_API_PREFIX VITE_PREJOIN_ENABLED VITE_DESKTOP_PROTOCOL

envsubst '${VITE_JITSI_SERVER} ${VITE_API_BASE_URL} ${VITE_API_PREFIX} ${VITE_PREJOIN_ENABLED} ${VITE_DESKTOP_PROTOCOL}' \
  < /usr/local/share/cloudmeet/runtime-config.template.js \
  > /usr/share/nginx/html/cm/runtime-config.js
exec /docker-entrypoint.sh "$@"
