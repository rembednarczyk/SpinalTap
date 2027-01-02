cd /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; V=../../wizja/shots/pelna-moc; M=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/moje; A=()
for t in 05 10 14 18 22 30; do A+=("$V-mega.png::wzór (wizja mega, inna kamera); gra: pochylenie $t st." "przed-pochyl/po/t$t.png::przed (main)" "r2-pochyl/po/t$t.png::po"); done
A+=("$V-mega.png::wzór; gra: zza Seki, x 340 na wschód, 18 st." "$M/tppE18-22.png::poprzednia runda" "r2-noc/po/tppE18.png::po")
A+=("$V-zdobienia.png::wzór (wizja zdobienia); gra: zza Seki, x 352 na zachód" "$M/tppW14-22.png::poprzednia runda" "r2-noc/po/tppW14.png::po")
A+=("$V-zdobienia.png::wzór; gra: mural, kadr z briefu" "przed-noc/po/mural.png::przed (main)" "r2-noc/po/mural.png::po")
A+=("$V-zdobienia.png::wzór; gra: mural z x 336, z -83" "$M/mural15-22.png::poprzednia runda" "r2-noc/po/mural15.png::po")
A+=("$V-dachy.png::wzór (wizja dachy); gra: CEBULARZ z x 300" "$M/ceb-22.png::poprzednia runda" "r2-noc/po/ceb.png::po")
A+=("$V-prog.png::wzór (wizja prog); gra: NEON KOI, samo look=full" "przed-full/po/koi.png::przed (main)" "r2-koi/po/koi.png::po")
A+=("$V-prog.png::wzór; gra: dzień 9:00 (wizja ma tylko noc)" "przed-rano/po/deptak.png::przed (main)" "r2-rano/po/deptak.png::po")
A+=("$V-prog.png::wzór; gra: południe (wizja ma tylko noc)" "przed-poludnie/po/deptak.png::przed (main)" "r2-poludnie/po/deptak.png::po")
A+=("r2-low/po/t18.png::low, pochylenie 18 st., po (program low bez zmian)" "przed-low/po/deptak.png::low przed (main)" "r2-low/po/deptak.png::low po")
A+=("film2/marsz-00.png::film po: marsz, klatka 0" "film2/marsz-18.png::marsz, klatka 18" "film2/marsz-35.png::marsz, klatka 35" "film2/obrot-00.png::film po: obrót, klatka 0" "film2/obrot-18.png::obrót, klatka 18" "film2/obrot-35.png::obrót, klatka 35")
python3 ark.py ark2.png 3 533 "${A[@]}"
