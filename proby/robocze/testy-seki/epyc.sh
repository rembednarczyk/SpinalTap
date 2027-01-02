S=/tmp/claude-0/s/999399459739/scratchpad/testy-seki; export NPY_DISABLE_CPU_FEATURES="X86_V4 AVX512_ICL AVX512_SPR" OPENBLAS_CORETYPE=Haswell
$S/venv/bin/python -I tools/blender/characters/head.py --hair A --out $S/glowa.vrm >/dev/null; export SEKI_GLOWA=$S/glowa.vrm
for t in "characters/test/test_wardrobe.py" "characters/test/test_base_layer.py" "characters/test/test_parts.py" "characters/test/test_clothcheck.py" "characters/test/test_collar.py" "characters/test/test_body_head.py" "characters/test/test_tkanki.py" "garments/test/test_atlas.py" "garments/test/test_coat.py" "garments/test/test_plecak.py" "garments/test/test_built.py" "garments/test/test_whole.py Numbers Seen Steps"; do
timeout 200 $S/venv/bin/python -I tools/blender/$t > $S/epyc.last 2>&1; echo "$t kod $?"; done
