#!/bin/bash
# p1d2a-zdj.sh <dist> <out> <zestaw...>   zestawy: noc nocf dzien dzienf elew
S=/tmp/claude-0/s/999399459739/scratchpad; D=$1; O=$2; shift 2; mkdir -p $O
R() { /home/user/bin/seki-heavy timeout 900 node $S/pm/zdj.mjs "$D" "$O/$1" "$2" $3 $4 >> $O/log.txt 2>&1; }
for z in "$@"; do case $z in
 noc) R full "weather=rain&look=full" 22 ${K:-zdobienia,mega,prog,dachy};;
 nocf) R farba "weather=rain&look=full,farba" 22 ${K:-zdobienia,mega,prog,dachy};;
 dzien) R full "weather=clear&look=full" 13 mega;;
 dzienf) R farba "weather=clear&look=full,farba" 13 mega;;
 elew) R elew "weather=rain&look=full,elewacje" 22 ${K:-zdobienia};;
esac; echo "$z gotowe" >> $O/log.txt; done
