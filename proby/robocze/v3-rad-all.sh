S=/tmp/claude-0/s/999399459739/scratchpad
for j in left:head two:head two:base park:head park:base one:head; do n=${j%%:*}; d=${j##*:}; bash $S/v3-rad.sh $d $S/v3-rad-$n.in $S/v3-rad-$n-$d.out; done; echo KONIEC
