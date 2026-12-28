cd /tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2
export OPENBLAS_NUM_THREADS=1
for a in "$@"; do nice timeout 900 python3 o.py $a 110 7 4 > o-${a// /-}.txt 2>&1 & done; wait
