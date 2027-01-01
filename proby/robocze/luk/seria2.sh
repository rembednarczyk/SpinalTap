while kill -0 $(cat /tmp/claude-0/s/999399459739/scratchpad/luk/seria1.pid) 2>/dev/null; do sleep 3; done
cd /tmp/claude-0/s/999399459739/scratchpad/luk
for k in 1 2; do [ $k = 1 ] && W="-340,-70;-438,-76;-105,-61;593,392;188,79;224,167;-361,67;456,-153;736,283" || W="912,437;872,740;876,642;733,739;-86,300;388,766;340,701;-394,-245"
./m.sh p-miejsca$k "$W" 1,2,3,4
MAIN=1 ./m.sh m-miejsca$k "$W" 1,2,3,4
done
