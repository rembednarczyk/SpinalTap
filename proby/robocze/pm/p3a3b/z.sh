# z.sh <wersja przed|po> <godzina> <katalog> <kadry,do 6> [dodatkowe parametry]
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3b; cd $P
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $P/dist-$1 $P/$3 "weather=${W:-rain}&look=${L:-full,elewacje}&crowd=off&traffic=off$5" $2 $4 $P/kadry.json 2>&1 | grep -v '^\[kon\]' 
