cd /tmp/claude-0/s/999399459739/scratchpad/v-e14b2-pliki/src
OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 /home/user/bin/seki-heavy timeout 500 python3 -I tools/blender/characters/seki/build.py --out /tmp/claude-0/s/999399459739/scratchpad/v-e14b2-pliki/b1.vrm
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 /home/user/bin/seki-heavy timeout 500 python3 -I tools/blender/characters/seki/build.py --out /tmp/claude-0/s/999399459739/scratchpad/v-e14b2-pliki/b2.vrm
sha256sum /tmp/claude-0/s/999399459739/scratchpad/v-e14b2-pliki/b?.vrm; echo KONIEC
