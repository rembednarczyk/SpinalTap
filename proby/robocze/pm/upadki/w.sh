K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
# w.sh <plik> : klek z c.sh bez smieci
awk '/tylglowa/ && $3>1.1 && $3<2.7 || /tylglowa 3.2/ || /kucki/ && $3<0.6' $K/$1
