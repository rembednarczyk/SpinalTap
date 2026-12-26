O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; a=$1; b=$2; shift 2
for w in kuro ume; do python3 -I war.py $w$a $w$b "$@"; done; bash p.sh kuro$b ume$b | grep -E "FAIL|Error"
for w in kuro ume; do python3 -I miary.py $w$b > m-$w$b.txt 2>&1 & done; wait; echo "== $b $@"; cat m-kuro$b.txt m-ume$b.txt | grep -E "KUC.*65|szarp|bieg ruch" | cut -c1-280
