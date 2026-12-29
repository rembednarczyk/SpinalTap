P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3w; cd $P; bash bud.sh || exit 1
for g in 22 13; do for k in targ1b,targ4d,podw2b,podw2d,doki1b,doki1d czech1b,czech1d,kan3d,kan4b,granicad; do bash z.sh po $g f-po2 $k; done; done
KW=1833 KH=616 bash z.sh po 22 tel-po2 granicad,doki1b,targ1b "&quality=low"
bash zf.sh po 22 full-po2 podw2b,granicad
echo KONIEC
