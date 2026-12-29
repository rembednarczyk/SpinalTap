P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w; cd $P; bash bud.sh
A=targ1b,targ4d,podw2b,podw2d,doki1b,doki1d; B=czech1b,czech1d,kan3d,kan4b,granicad
for d in po przed; do for g in 22 13; do for k in $A $B; do bash z.sh $d $g f-$d $k; done; done; done
KW=1833 KH=616 bash z.sh po 22 tel-po granicad,doki1b,targ1b "&quality=low"
for d in po przed; do sed 's/look=full,elewacje/look=full\&models=off/;s/rain/clear/' z.sh > zf.sh; bash zf.sh $d 22 full-$d podw2b,granicad; done
echo KONIEC
