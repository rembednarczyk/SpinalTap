#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad/v-luk2; W=/tmp/claude-0/s/999399459739/scratchpad/v-luk2-wt
for s in A B C; do $V/seria.sh $W $s; done; echo koniec > $V/wszystko.kod
