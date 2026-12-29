cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi1; Z=/tmp/claude-0/s/999399459739/scratchpad/koi4/zdj2; rm -rf $Z; mkdir -p $Z/{full,elew}
H="/home/user/bin/seki-heavy timeout 900 node zdj-fin.mjs"; R='weather=rain&crowd=off&traffic=off&look='
$H /tmp/claude-0/s/999399459739/scratchpad/koi4/dist-po $Z/full 22 "${R}full" bruk,a10,s10,k40+karp
$H /tmp/claude-0/s/999399459739/scratchpad/koi4/dist-po $Z/elew 22 "${R}full,elewacje" bruk,skos,s10,k40+karp
echo koniec
