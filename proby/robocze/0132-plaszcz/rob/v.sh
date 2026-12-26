O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; f=$1
a="$O/$f.vrm:$O/$f.poz.json"
python3 -I $O/look.py $O/v-$f.png ${2:-.72} ${3:-0,75,180} "$a:stanie:60" "$a:chód:5,13,20" "$a:bieg:4,9,14" "$a:zwrot:22,30" "$a:siad:30,90" "$a:kucanie:25,90"
