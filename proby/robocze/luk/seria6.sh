while kill -0 $(cat /tmp/claude-0/s/999399459739/scratchpad/luk/koniec.pid) 2>/dev/null; do sleep 3; done
cd /tmp/claude-0/s/999399459739/scratchpad/luk
./m.sh q-zakr -93,325 1,2,3,4,5,6,7,8,9,10,11,12 60 60 -93,265
./m.sh q-cicha24 -188,152 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24
PROB=100 /home/user/bin/seki-heavy ./s.sh q-sonda100
