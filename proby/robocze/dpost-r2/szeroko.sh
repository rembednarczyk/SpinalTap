#!/bin/bash
# wszystkie linie co 45 m, jedno miejsce przed maską
S=/tmp/claude-0/s/999399459739/scratchpad
export P_PL='[["*",20],["*",65],["*",110],["*",155],["*",200],["*",245],["*",290],["*",335],["*",380],["*",425.5],["*",470]]' P_MODES=przed
P_SEEDS=31 $S/dpost-r2/run.sh $1 $2-31
P_SEEDS=32 $S/dpost-r2/run.sh $1 $2-32
