# kw-q.sh nazwa: 4 kierunki, 2 predkosci
P=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
V_OUT=$P/kw-$1.json V_FPS=60 V_WAYS=0,45,225,270 V_V=1.4,3.5 V_N=24 timeout 115 bash $P/kw-go.sh
