# pelna.sh <nazwa>: pełna budowa pliku gry, plik do zdjęć, cztery widoki
S=/tmp/claude-0/s/999399459739/scratchpad/e14a2; cd /home/user/SpinalTap/.claude/worktrees/rysunek
/home/user/bin/seki-heavy timeout 500 python3 -I tools/blender/characters/seki/build.py --out $S/po.vrm | tail -3; cd $S; python3 plik.py po.vrm /root/wzor-seki/e14a2/$1.vrm && bash orto.sh $1
