#!/bin/bash
# p1d2a3-p.sh <n> [lista]: podgląd i zestaw kadrów w jednym obrazku
S=/tmp/claude-0/s/999399459739/scratchpad; $S/p1d2a3-run.sh $1 ${2:-p1d2a3-l.json}; tail -3 $S/pm/p1d2a/pod/$1.log
