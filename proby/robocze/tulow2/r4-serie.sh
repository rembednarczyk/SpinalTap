# r4-serie.sh <drzewo> <wersja> <tag> <ujecia|wszystkie> <kto> ...
K=/tmp/claude-0/s/999399459739/scratchpad/tulow2; cd $K; T=$1; V=$2; G=$3; U=$4; shift 4; export IDS=1
[ $U = wszystkie ] && U=chod-przod,chod-tyl,chod-bok,bieg-przod,bieg-tyl,bieg-bok,sprint-przod,sprint-tyl,sprint-bok
for w in "$@"; do /home/user/bin/seki-heavy timeout 900 node r4-film.ts $K/$T $V $w $U $G 2>&1 | cut -c1-900; done; echo KONIEC
