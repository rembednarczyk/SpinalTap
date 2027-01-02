K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; P=${1:-a}
[ -n "$KOPIA" ] || STANY=stoi,kucki,chod0,chod4,chod8,chod12 $K/v.sh ${P}1
STANY=chod16,chod20,chod24,chod28,bieg3,bieg8 $K/v.sh ${P}2
KTO=hana STANY=stoi,chod7,kucki UBR=1 SEK=3.5 $K/v.sh ${P}3
STANY=cios3,cios8,cios14,moc8,moc16 STRONY=przod,tyl,prawo GDZIE=tulow KTO=kaito,hana,mori $K/v.sh ${P}4
STANY=kucki STRONY=prawo,lewo RECE=1 SEK=1.2 $K/v.sh ${P}5
echo WSZYSTKO
