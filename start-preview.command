#!/bin/sh
set -eu

cd "$(dirname "$0")"
printf 'Keep this window open. Press Control-C to stop the server.\n\n'
exec python3 preview-server.py 8767
