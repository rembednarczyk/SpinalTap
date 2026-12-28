#!/bin/bash
# build.sh <root> <out>
set -e
export ROOT=$1 OUT=$2 CACHE=/tmp/claude-0/s/999399459739/scratchpad/v-okna2/cache
cd "$(dirname "$0")"; $ROOT/packages/app/node_modules/.bin/vite build --config vite.config.mjs 2>&1 | tail -${3:-5}
