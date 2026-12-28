#!/bin/bash
# build.sh <root> <out>
set -e
export ROOT=$1 OUT=$2 CACHE=/tmp/okna2-vite
cd "$(dirname "$0")"; $ROOT/packages/app/node_modules/.bin/vite build --config vite.config.mjs 2>&1 | tail -${3:-5}
