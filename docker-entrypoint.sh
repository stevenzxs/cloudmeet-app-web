#!/bin/sh
set -eu
node /usr/local/bin/runtime-config.mjs > /usr/share/nginx/html/cm/runtime-config.js
exec /docker-entrypoint.sh "$@"
