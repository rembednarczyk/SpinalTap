#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad
until grep -q "KONIEC [AB]" $S/v-kop4-progress.txt; do sleep 2; done
$S/v-kop4-run.sh R zmiana:0 rodzic:0 main:0
