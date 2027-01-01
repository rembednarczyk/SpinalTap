#!/bin/bash
# proste głowy Kaito i gangera (na GitHubie patrzą w ziemię): 4 kadry tutaj
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
until curl -s -m 200 127.0.0.1:8792 -d '{}' >/dev/null; do sleep 3; done
export DIST=$PWD/dist-po
timeout 900 node zl5.mjs cien nowe $PWD/r5/w5 g-kaito-13,g-ganger-13
timeout 900 node zl5.mjs kat nowe $PWD/r5/w5 g-kaito-15,g-ganger-15
timeout 60 node zl5.mjs stop
echo KONIEC > r5/proste.koniec
