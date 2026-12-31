#!/bin/bash
# bieg.sh <drzewo> <katalog wyniku> <części...>
cd "$1"; o=$2; shift 2; for c in "$@"; do timeout 1700 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/przejscia/przed-$c.ts --timeout 1400 --out $o; done
