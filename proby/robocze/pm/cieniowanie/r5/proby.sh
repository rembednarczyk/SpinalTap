#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; export DIST=$PWD/dist-po
until curl -s -m 200 127.0.0.1:8792 -d '{}' >/dev/null; do sleep 3; done
timeout 900 node zl5.mjs rzadA dzis $PWD/r5/wa ume-t100
timeout 900 node zl5.mjs rzadA nowe $PWD/r5/wl rzad quality=low
timeout 900 node zl5.mjs rzadA nowe $PWD/r5/wn ume-t100
echo K > r5/proby.koniec
