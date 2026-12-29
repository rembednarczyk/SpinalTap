# testy.sh sufiks plik...   (każdy test w jednej linii wyniku)
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; K=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k; export SEKI_GLOWA=$K/glowa.vrm
for f in "${@:2}"; do n=$(basename $f .py); timeout 900 python3 -I $f > $K/t/$n-$1.log 2>&1; echo "$n $? $(tail -1 $K/t/$n-$1.log)"; done > $K/t/wynik-$1.txt; echo k >> $K/t/wynik-$1.txt
