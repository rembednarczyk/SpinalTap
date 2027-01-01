cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; ./buduj.sh $PWD/dist-r4 > r4/o3.log 2>&1
r4/runn.sh r4/o3-a.log cien nowe r4/o3 g-seki-13,g-seki-30,m15a
r4/runn.sh r4/o3-b.log kat nowe r4/o3 g-seki-15
BEZ= r4/runn.sh r4/o3-c.log cien dzis r4/o3d g-seki-13,m15a
echo KONIEC >> r4/o3.log
