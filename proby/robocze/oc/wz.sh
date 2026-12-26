cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wizja
while read n k; do [ -s /tmp/claude-0/s/999399459739/scratchpad/oc/w/$n.png ] || timeout 280 node shot.mjs pelna-moc prog /tmp/claude-0/s/999399459739/scratchpad/oc/w/$n.png --w 1280 --h 720 --p "kam=$k"; done <<K
gora 321.5,0.75,73.3,316.4,15,93.6,40,0
dach 321,19,66,316,17,94,55,0
dach2 321.5,19,66,316.5,17,94,55,0
polnocdach 318,18,92,318,15.5,66,50,0
kurt50 329,1.6,87,378,8,96.5,40,0
kurt20 358,1.6,95,378,8.5,97.6,55,0
K
