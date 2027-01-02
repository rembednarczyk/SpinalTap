# raz.sh <nazwa> [siatka]: ciało, plik, cztery widoki z gry
cd /tmp/claude-0/s/999399459739/scratchpad/e14a2
if [ "$2" = siatka ]; then /home/user/bin/seki-heavy timeout 400 python3 r4/cialo4.py | tail -1; else python3 szybki.py; fi
python3 plik.py po && cp /root/wzor-seki/e14a2/pod-po.vrm /root/wzor-seki/e14a2/$1.vrm && bash orto.sh $1 && rm /root/wzor-seki/e14a2/$1.vrm
