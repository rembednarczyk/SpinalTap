#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; while ! grep -q koniec dzien.log 2>/dev/null; do sleep 5; done
for c in marsz obrot; do /home/user/bin/seki-heavy timeout 900 node film-b.mjs $PWD/dist-po $PWD/film2 $c > film2b-$c.log 2>&1; done; echo koniec > film2b.log
