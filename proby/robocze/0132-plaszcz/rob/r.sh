# r.sh N : build, poses, numbers
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O
bash $O/b.sh $1 | grep -v "^UBR"; bash $O/p.sh kuro$1 ume$1 | grep -E "FAIL|Error|passed"
for w in kuro ume; do python3 -I $O/miary.py $w$1 ${2:-wzor8} > $O/m-$w$1.txt 2>&1 & done; wait; cat $O/m-kuro$1.txt $O/m-ume$1.txt
