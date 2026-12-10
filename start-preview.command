#!/bin/sh
set -eu

cd "$(dirname "$0")"
printf 'DAW preview: http://127.0.0.1:8767/\n'
printf 'Keep this window open. Press Control-C to stop the server.\n\n'
exec python3 -m http.server 8767 --bind 127.0.0.1
