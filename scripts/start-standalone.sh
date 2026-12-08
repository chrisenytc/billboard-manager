#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
standalone="$root/.next/standalone"

rm -rf "$standalone/public" "$standalone/.next/static" "$standalone/drizzle"
mkdir -p "$standalone/.next"
cp -R "$root/public" "$standalone/public"
cp -R "$root/.next/static" "$standalone/.next/static"
cp -R "$root/drizzle" "$standalone/drizzle"

# Bind every interface. A runner hostname in HOSTNAME would hide port 3100
# from the UI tests.
export HOSTNAME=0.0.0.0
export PORT="${PORT:-3000}"

exec node "$standalone/server.js"
