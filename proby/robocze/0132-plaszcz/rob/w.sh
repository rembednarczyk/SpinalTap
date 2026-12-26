# w.sh FROM TO keys... : variant of both figures, poses, numbers (short)
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; a=$1; b=$2; shift 2
for w in kuro ume; do python3 -I war.py $w$a $w$b "$@"; done; bash $O/p.sh kuro$b ume$b | grep -E "FAIL|Error"
for w in kuro ume; do python3 -I $O/miary.py $w$b ${W:-wzor8} > $O/m-$w$b.txt 2>&1 & done; wait; cat $O/m-kuro$b.txt $O/m-ume$b.txt | grep -vE "kl (50|80) |chód ruch|^    *(12|15|18|33|39|45|48|51|54|60)  *-?[0-9]"
