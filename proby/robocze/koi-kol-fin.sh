#!/bin/bash
until grep -q koniec /tmp/claude-0/s/999399459739/scratchpad/koi-kol-przed.log; do sleep 3; done
/tmp/claude-0/s/999399459739/scratchpad/koi-kol-seria.sh sc
