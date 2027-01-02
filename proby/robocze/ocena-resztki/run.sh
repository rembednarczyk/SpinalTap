cd /tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
node zywa.mjs 8797 > /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-resztki/zywa.log 2>&1 & P=$!; sleep 3
c() { curl -sN --max-time 400 --data-binary "$1" http://127.0.0.1:8797/; }
c '{"dist":"/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki/dist-po","out":"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-resztki/po","q":"high","nazwa":"slonce-A","lista":"kaito-t-20+ume-t-20+hana-l-20","prosto":1}'
c '{"dist":"/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki/dist-po","out":"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-resztki/po","q":"high","nazwa":"noc-D","lista":"hana-p-20+kaito-p-20+t1-t-30","prosto":1}'
curl -s --data-binary stop http://127.0.0.1:8797/; sleep 5; kill $P 2>/dev/null; echo KONIEC
