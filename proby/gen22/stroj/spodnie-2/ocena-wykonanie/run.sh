set -e
cd $(dirname $0)
(time timeout 280 nice -n 10 node strona/build-main.mjs) 2>&1 | tail -5
cd repo && patch -p1 < ../../obrys.diff && cd ..
sed -n 370,475p repo/packages/engine/src/npr/toon-shader.ts > /dev/null
(time timeout 280 nice -n 10 node strona/build.mjs) 2>&1 | tail -5
ls dist dist-main
