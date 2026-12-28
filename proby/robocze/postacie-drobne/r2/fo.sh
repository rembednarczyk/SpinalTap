cd /tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2; export OPENBLAS_NUM_THREADS=1
for a in "$@" ; do set -- $a; nice timeout 1000 python3 $1.py talk,pace $2 $3 $4 > $1-$2.txt 2>&1 & done; wait
