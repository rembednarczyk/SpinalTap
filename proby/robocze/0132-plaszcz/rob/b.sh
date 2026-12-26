cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
for c in kurosawa:kuro ume:ume; do python3 -I tools/blender/garments/garmentbuild.py --card tools/blender/characters/chars/${c%:*}/karta.json --ubrania koszula,spodnie,plaszcz --out $O/${c#*:}$1.vrm 2>&1 | tail -4 & done; wait
