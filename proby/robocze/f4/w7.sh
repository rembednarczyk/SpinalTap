cd /tmp/claude-0/s/999399459739/scratchpad/f4; N=/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/${4:-n9}.vrm; n=x$$
export $1; [ -n "$2" ] && export SPEC="{\"grip\":$2}"; V=${3:-c7}
echo "## $1 $2 | x0,1: $(node --experimental-transform-types --no-warnings wolno.ts $V $N | awk '{printf "%s %s/%s  ",$2,$4,$NF}') 120 kl: $(FPS=120 node --experimental-transform-types --no-warnings wolno.ts $V $N | awk '{printf "%s %s/%s  ",$2,$4,$NF}')"
[ -n "$5" ] || { bash run.sh $V $n 1 $N >/dev/null;  python3 -I pok.py $n 1; rm -r wyn/$n; }
