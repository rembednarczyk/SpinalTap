#!/bin/bash
# seria.sh <scena> <jak> <katalog> <kadry> [extra]: czeka na grę na 8792 i zleca
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
until curl -s -m 200 127.0.0.1:8792 -d '{}' >/dev/null; do sleep 3; done
node zl5.mjs "$@"
