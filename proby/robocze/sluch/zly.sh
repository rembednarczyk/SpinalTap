set -e
# SpinalTap: modele do rozpoznawania dzwiekow gry (CLAP i AST, ok. 0,5 GB, licencje Apache-2.0 i BSD), tylko lokalnie.
# Blad pobierania nie zatrzymuje startu sesji.
if [ -d SpinalTap ] && [ ! -f /tmp/claude-0/s/999399459739/scratchpad/sluch/zle/gotowe ]; then
  bash -e <<'SLUCH' || echo "sluch: modele dzwieku niezainstalowane, sesja startuje bez nich"
    H=https://huggingface.co/Xenova; mkdir -p /tmp/claude-0/s/999399459739/scratchpad/sluch/zle/clap /tmp/claude-0/s/999399459739/scratchpad/sluch/zle/ast; cd /tmp/claude-0/s/999399459739/scratchpad/sluch/zle
    C=$H/clap-htsat-unfused/resolve/c28f2883575e590e04d3146ff0713c2448d691ba
    A=$H/ast-finetuned-audioset-10-10-0.4593/resolve/249a1fbf0286b40e7f1ed687a8ae396997bf7dc6
    python3 -m venv v; v/bin/pip -q --disable-pip-version-check install onnxruntime==1.32.0 numpy==2.6.0 tokenizers==0.22.2
    curl -sSfL --retry 3 -o clap/audio.onnx $C/onnx/audio_model.onnx
    curl -sSfL --retry 3 -o clap/text.onnx $C/onnx/text_model_quantized.onnx
    curl -sSfL --retry 3 -o clap/tokenizer.json $C/niema.json
    curl -sSfL --retry 3 -o ast/m.onnx $A/onnx/model_quantized.onnx
    curl -sSfL --retry 3 -o ast/config.json $A/config.json
    sha256sum -c --quiet <<'SUMY'
a1c2b43c44f71e0fa841a4b86700886c199bf87699ea45632c4d831bc6c88957  clap/audio.onnx
1a3df8b197e249816e08415fd040434c44762b2eea7eb7bf8a48a0f0bf3c14e5  clap/text.onnx
dc239041d98de27ffc3975473a1a23e3db4c937b23c138c38bbc66588bd247e5  clap/tokenizer.json
807d244b58a30eaa89f0a721fb841619c696857aabe4eac93769bd0b61497f61  ast/m.onnx
49d0dce922da23685787c73a874d9b1ffa97297f8cc4dc0a4e8bef219725e44d  ast/config.json
SUMY
    touch gotowe
SLUCH
fi
echo DALEJ
