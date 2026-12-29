cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; Z=/tmp/claude-0/s/999399459739/scratchpad/koi4/zdj; mkdir -p $Z/{po-full,po-elew,przed-full,przed-elew,po-low}
H="/home/user/bin/seki-heavy timeout 900 node zdj-fin.mjs"; R='weather=rain&crowd=off&traffic=off&look='
$H /tmp/claude-0/s/999399459739/scratchpad/koi4/dist-po $Z/po-full 22 "${R}full" a10,skos,bruk,s10
$H /tmp/claude-0/s/999399459739/scratchpad/koi4/dist-po $Z/po-elew 22 "${R}full,elewacje" a10,skos,bruk,s10
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-przed $Z/przed-full 22 "${R}full" a10,skos,bruk,s10
$H /tmp/claude-0/s/999399459739/scratchpad/pm/koi1/dist-przed $Z/przed-elew 22 "${R}full,elewacje" skos,bruk
$H /tmp/claude-0/s/999399459739/scratchpad/koi4/dist-po $Z/po-low 22 "${R}full&quality=low" a10,skos
echo koniec
