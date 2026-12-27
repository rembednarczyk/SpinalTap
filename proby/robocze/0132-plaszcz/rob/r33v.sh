# r33v.sh TAG [names] : env CAP CREASE; poses of the 40 files as TAG, the crease, the pocket and the crouch
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O
for w in kuro ume; do ln -sf $w${SRC:-40}.vrm $w$1.vrm; ln -sf $w${SRC:-40}.json $w$1.json; done
bash p.sh kuro$1 ume$1 | grep -E "FAIL|Error|failed"; echo "== $1 CAP=$CAP CREASE=$CREASE"
python3 r33tusz.py r33t-$1.png kucanie:70 kuro$1 ume$1; python3 r33kiesz.py r33p-$1.png kucanie:45,70 kuro$1 ume$1
