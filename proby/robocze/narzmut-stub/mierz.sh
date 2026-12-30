S=/tmp/claude-0/s/999399459739/scratchpad; T=$S/narzmut-stub; export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2
cd /home/user/SpinalTap/.claude/worktrees/narzedzia-mut/tools/blender
one(){ # plik klasa
  t0=$(date +%s%N); timeout 15 python3 -I $1 $2 > $T/o.txt 2>&1; r=$?; t1=$(date +%s%N)
  timeout 15 python3 -I $T/bez.py $1 $2 > $T/b.txt 2>&1; b=$?; t2=$(date +%s%N)
  echo "$(basename $1) $2 zwykly:$r $(( (t1-t0)/1000000 ))ms bez_scipy:$b $(( (t2-t1)/1000000 ))ms $(grep -oE 'SCIPY [a-zA-Z._]+' $T/b.txt | sort | uniq -c | tr '\n' ' ') $(grep -E '^(FAILED|OK|Ran)' $T/o.txt | tr '\n' ' ')"
}
while read f c; do case "$f $c" in *_built.py*|*Files|*Poses) continue;; esac; one garments/test/$f $c; done < $T/klasy.txt
for f in characters/test/test_*.py; do case $f in *poses.py) continue;; esac; for c in $(grep -oP "^class \K\w+(?=\(unittest)" $f); do one $f $c; done; done
echo koniec
