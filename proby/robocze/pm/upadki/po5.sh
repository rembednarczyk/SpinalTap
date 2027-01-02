#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki
while ! grep -q WSZYSTKO $K/r14.log; do sleep 3; done
KTO=mori,kaito,ganger STANY=stoi,chod8 STRONY=tyl,lewo,prawo $K/v.sh c1 > $K/c1.log 2>&1
$K/film5.sh nowe 11 3 6 > $K/f5a.log 2>&1
$K/film5.sh nowe 8 5 12 > $K/f5b.log 2>&1
$K/film5.sh runda 12 > $K/f5c.log 2>&1
