cd /tmp/claude-0/s/999399459739/scratchpad/tulow2
bash r2-f.sh $1 hana chod-przod-blisko; python3 r2-pole.py $1/po/hana/chod-przod-blisko 300,320,420,480;  convert $1/po/hana/chod-przod-blisko/00{07,08,09,10,11,41,42,43,44}.jpg -crop 210x190+210+300 +repage +append D-$1.png; convert D-dzis.png D-ugin.png D-a.png D-$1.png -append r2-d.png
