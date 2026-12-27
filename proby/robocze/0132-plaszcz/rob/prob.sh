# prob.sh FROM TO keys... : variant, poses, oc
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; a=$1; b=$2; shift 2
for w in kuro ume; do [ $a = $b ] || python3 -I war.py $w$a $w$b "$@"; done; bash p.sh kuro$b ume$b | grep -E "FAIL|Error"
for w in kuro ume; do python3 -I oc.py $w$b > oc-$w$b.txt 2>&1 & done; wait; echo "== $b $@"; cat oc-kuro$b.txt oc-ume$b.txt
