S=/tmp/claude-0/s/999399459739/scratchpad
for i in $(seq 11); do sleep 10; a=0; grep -q "Duration" $S/e14i-testy2.log && a=1; b=0; [ -f $S/e14i-mut3/mutate.json ] && b=1; c=0; grep -q '"finishedAt"\|"kod"\|"code"' $S/e14i-gates4/gates.json 2>/dev/null && c=1; [ $a$b = 11 ] && break; done
echo "testy=$a mutacje=$b"
grep -E "×|Tests |Duration|Test Files|Error" $S/e14i-testy2.log | cut -c1-200; tail -5 $S/e14i-mut3.log | cut -c1-200; tail -3 $S/e14i-gates4/gates.log
