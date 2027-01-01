cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; ./buduj.sh $PWD/dist-r4 > r4/o1.log 2>&1
r4/runn.sh r4/o1-a.log cien nowe r4/o1a m-0,g-mori-20,g-mori-30
echo '(()=>{globalThis.__gl={front:true,behind:0.0,px:0.3};return 1})()' > r4/gl1.js
echo '(()=>{globalThis.__gl={px:0};return 1})()' > r4/gl2.js
node zl4.mjs eval r4/gl1.js >> r4/o1.log 2>&1; r4/runn.sh r4/o1-b.log cien nowe r4/o1b m-0,g-mori-20,g-mori-30
node zl4.mjs eval r4/gl2.js >> r4/o1.log 2>&1; r4/runn.sh r4/o1-c.log cien nowe r4/o1c m-0,g-mori-20,g-mori-30
echo KONIEC >> r4/o1.log
