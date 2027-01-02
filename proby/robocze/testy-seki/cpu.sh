#!/bin/bash
# the same build as other processors would do it: numpy's and OpenBLAS's kernels forced down
S=/tmp/claude-0/s/999399459739/scratchpad/testy-seki; cd /home/user/SpinalTap/.claude/worktrees/seki-testy-ci
b() { n=$1; shift; s=$(date +%s); env "$@" $S/venv/bin/python -I tools/blender/characters/seki/build.py --out $S/seki-$n.vrm > $S/seki-$n.log 2>&1; echo "$n kod $? $(( $(date +%s)-s )) s $(sha256sum < $S/seki-$n.vrm | cut -c1-16)" >> $S/cpu.txt; }
echo "gra $(sha256sum < packages/app/public/models/seki.vrm | cut -c1-16)" > $S/cpu.txt
b pypi A=1 &
b avx2 NPY_DISABLE_CPU_FEATURES="X86_V4 AVX512_ICL AVX512_SPR" OPENBLAS_CORETYPE=Haswell &
wait
b zen NPY_DISABLE_CPU_FEATURES="X86_V4 AVX512_ICL AVX512_SPR" OPENBLAS_CORETYPE=Zen &
b v2 NPY_DISABLE_CPU_FEATURES="X86_V3 X86_V4 AVX512_ICL AVX512_SPR" OPENBLAS_CORETYPE=Nehalem &
wait
