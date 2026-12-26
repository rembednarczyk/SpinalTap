O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; b=$2
bash w.sh "$@" | grep -E "KUC|szarp|bieg ruch" | cut -c1-330; for w in kuro ume; do python3 -I $O/uskok.py $w$b | grep "stanie pol"; done; python3 -I mib.py 12 ume$b kuro$b | sed 's/szarp.*//'
