#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; L=$S/pm/lampiony; cd $S/wizja; mkdir -p $L/wzor
z(){ /home/user/bin/seki-heavy timeout 300 node shot.mjs pelna-moc mega $L/wzor/$1.png --w 1280 --h 720 --p "kam=$2" >> $L/wzor.log 2>&1; }
z t14 329.5,2.6,-92.5,346.306,-2.238,-82.797,60,0
z t18 329.5,2.6,-92.5,345.973,-3.58,-82.989,60,0
z t22 329.5,2.6,-92.5,345.559,-4.892,-83.228,60,0
z mural 333.5,0.95,-84.3,324.4,8.4,-72.6,50,0
z ceb304 304,2.6,-82,283,13,-66,60,0
z koi 322,1.6,-83,317.5,5.5,-94,55,0
echo koniec >> $L/wzor.log
