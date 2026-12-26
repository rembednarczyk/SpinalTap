cd /tmp/claude-0/s/999399459739/scratchpad/v-p3b2
H=/home/user/bin/seki-heavy
$H timeout 900 node v-kadry.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po po 'weather=clear&look=full,elewacje' 22 kadry.json luk0,luk1,okno0,okno1
$H timeout 900 node v-kadry.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po po 'weather=clear&look=full,elewacje' 22 kadry.json lodA,lodM,lodB
$H timeout 900 node v-kadry.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/dist-po po 'weather=rain' 13 kadry.json dachy
$H timeout 900 node v-kadry.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/wspolne/f2a2439/dist przed 'weather=rain' 13 kadry.json dachy
$H timeout 900 node v-kadry.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/wspolne/f2a2439/dist przed 'weather=clear&look=full,elewacje' 22 kadry.json lodA,lodM,lodB
echo KONIEC
