# r33u.sh TAG : as r33v.sh for ume alone, with a sheet: true view 45, 90, 0 | ink | pocket
for w in ${KTO:-ume}; do ln -sf $w${SRC:-40}.vrm $w$1.vrm; ln -sf $w${SRC:-40}.json $w$1.json; bash p.sh $w$1 | grep -E "FAIL|Error|failed"; echo "== $1 $CAP $CREASE $X"
python3 r33tusz.py r33t-$w$1.png kucanie:${K:-70} $w$1; python3 r33kiesz.py r33p-$1.png kucanie:${K:-70} $w$1;  python3 -I zoom.py $w$1 kucanie ${K:-70} zz-$w$1.png; done
