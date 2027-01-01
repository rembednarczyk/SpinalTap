S=/tmp/claude-0/s/999399459739/scratchpad/grzezna
$S/r2-seria.sh $S/wt-po po 6 7; $S/r2-seria.sh $S/wt-main main 6 7
cd $S; export ZM=gz-mars2.ts GZ_CO=1; WT=$S/wt-po ./mars.sh r2 1 2 3 > out/mars-r2.txt 2>&1; echo KONIEC-WSZYSTKO >> out/r2-seria.txt
