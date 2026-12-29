for l in full,elewacje full; do /home/user/bin/seki-heavy timeout 900 node geo.mjs ../dist-po $l geo-$l; done > geo.log 2>&1
