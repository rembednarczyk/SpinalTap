# r5-serie.sh <drzewo> <wersja> <tag> <ujecia> <kto> ...
K=/tmp/claude-0/s/999399459739/scratchpad/tulow2; cd $K; T=$1; V=$2; G=$3; U=$4; shift 4; export IDS=1
R=chod-przod,chod-tyl,chod-bok,bieg-przod,bieg-tyl,bieg-bok,sprint-przod,sprint-tyl,sprint-bok; P=stoi-przod,stoi-tyl,stoi-bok,q-siad,q-kuca,q-kuca-tyl,q-upadek,q-trafienie,q-zachwianie
[ $U = ruch ] && U=$R; [ $U = pozy ] && U=$P
for w in "$@"; do /home/user/bin/seki-heavy timeout 900 node r5-film.ts $K/$T $V $w $U $G 2>&1 | cut -c1-900; done; echo KONIEC
