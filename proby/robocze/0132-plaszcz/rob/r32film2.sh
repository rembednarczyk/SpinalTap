R=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
while pgrep -f "klatki4 --ujecia 12,13" >/dev/null; do sleep 2; done
H="/home/user/bin/seki-heavy timeout 900 bash $R/r32para.sh"
$H klatki4 40 12,13 1
for n in 14,15 2,3 4,5 8,9 0,1; do $H klatki4 40 $n; done
for n in 12,13 14,15; do $H klatki3 31 $n; done; echo KONIEC
