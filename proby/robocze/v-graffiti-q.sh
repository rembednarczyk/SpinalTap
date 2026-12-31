cd /tmp/claude-0/s/999399459739/scratchpad
H=/home/user/bin/seki-heavy
while ! grep -q KONIEC v-graffiti-z1b.log; do sleep 3; done
rm -f v-graffiti-gl.log v-graffiti-wid.txt
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=low&touch" >> v-graffiti-gl.log 2>&1
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=low&touch&look=full,elewacje" >> v-graffiti-gl.log 2>&1
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=high" kontekst >> v-graffiti-gl.log 2>&1
$H timeout 400 node v-graffiti-wid.mjs 0 10 > v-graffiti-wid.log 2>&1
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=high&look=full" >> v-graffiti-gl.log 2>&1
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=high&look=full,elewacje" >> v-graffiti-gl.log 2>&1
$H timeout 400 node v-graffiti-gl.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/graffiti/dist-po /tmp/claude-0/s/999399459739/scratchpad/v-graffiti-gl "quality=low&touch&look=full" blad >> v-graffiti-gl.log 2>&1
for o in 10 20 30 40 50 60; do $H timeout 500 node v-graffiti-wid.mjs $o 10 >> v-graffiti-wid.log 2>&1; done
echo KONIEC >> v-graffiti-gl.log
