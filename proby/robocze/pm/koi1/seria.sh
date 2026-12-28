#!/bin/bash
K=/tmp/claude-0/s/999399459739/scratchpad/pm/koi1; cd $K; rm -rf po fala low pro po1 po2
N='weather=rain&look=full,elewacje&crowd=off&traffic=off'; D='weather=clear&look=full,elewacje&crowd=off&traffic=off'; L='weather=rain&quality=low&look=full,elewacje&crowd=off&traffic=off'
H="/home/user/bin/seki-heavy timeout 900 node zdj.mjs"
$H $K/dist-po po 22 "$N" a4,a10,skos,bruk,k10+karp,k40+karp
$H $K/dist-po po 22 "$N" s10,bar
$H $K/dist-po po 13 "$D" a10,s10,k10+karp,k40+karp
$H $K/dist-po-fala fala 22 "$N" s10,k10+karp,k40+karp
$H $K/dist-po-fala fala 13 "$D" s10,k10+karp,k40+karp
$H $K/dist-po low 22 "$L" a10,bruk
$H $K/dist-po zwykly 22 "weather=rain&crowd=off&traffic=off" s10
$H $K/dist-przed przed 13 "$D" k40
echo koniec
