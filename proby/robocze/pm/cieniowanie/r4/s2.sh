cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; ./buduj.sh $PWD/dist-r4 > r4/o2.log 2>&1
node zl4.mjs stop; sleep 3
i=a; for px in 0.5 0.75 0.95; do
echo "(()=>{globalThis.__gl={px:$px};return 1})()" > r4/gl.js
[ $i = a ] || node zl4.mjs eval r4/gl.js >> r4/o2.log 2>&1
r4/runn.sh r4/o2-$i.log cien nowe r4/o2$i m-0,g-mori-20,g-mori-30; i=$(echo $i | tr abc bcd); done
echo KONIEC >> r4/o2.log
