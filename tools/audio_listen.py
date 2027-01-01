"""What two local models hear in the game's recordings (user's decision of 1.01.2027): CLAP matches a sound to
descriptions, AST names it with AudioSet labels. Neither says whether a sound is good: they catch one that does
not fit its event (a fist that sounds like a blade, G-2353). Nothing leaves the machine.

The models sit in /opt/sluch, put there by the cloud environment's setup script (Seki Senshi only).

Usage: python3 -I tools/audio_listen.py FILE|CUE ... [--opis "english words"]   (pnpm sluch)
Run with no arguments: the self-test of the spectrograms, without the models.
"""
import json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, '..', 'packages', 'app', 'public', 'audio')
MODELS = '/opt/sluch'
VENV = f'{MODELS}/v/bin/python'

HELP = """Co słychać w nagraniach gry: opis z modelu CLAP i etykiety z modelu AST, lokalnie, bez wysyłania plików.

Użycie: pnpm sluch <plik.ogg | początek nazwy> ... [--opis "english words"] ...
Wejście: pliki audio albo początki nazw z packages/app/public/audio (np. punch-body); --opis dodaje własny opis po angielsku.
Wyjście: na nagranie trzy najbliższe opisy CLAP w procentach i cztery etykiety AST w procentach.
  Próba na 23 dźwiękach gry (1.01.2027): CLAP trafia od razu 17, w pierwszej trójce 19; krótkie stuki (krok, szkło, młotek) myli.
  Model nie ocenia, czy dźwięk brzmi dobrze: to zostaje dla człowieka.
Kody: 0 gotowe, 2 brak pliku albo złe wywołanie, 3 brak modeli w /opt/sluch (instaluje je skrypt startowy środowiska).
Przykład: pnpm sluch swing punch-body --opis "a wooden bat hitting a body"
"""

DESCRIPTIONS = {
    'cios w ciało': 'the sound of a fist punching a body',
    'ostrze': 'the sound of a sword or knife blade slicing',
    'świst': 'a dull whoosh of air, something swung',
    'garnek, blacha': 'a metal pot or pan being struck',
    'strzał': 'a gunshot',
    'klakson': 'a car horn',
    'drzwi auta': 'a car door closing',
    'szkło': 'glass breaking',
    'deszcz': 'rain falling',
    'silnik': 'a car engine running',
    'syrena': 'a siren or alarm',
    'poślizg': 'car tires skidding',
    'krok': 'a footstep',
    'przeładowanie': 'a gun being reloaded',
    'klik': 'a user interface click or beep',
    'wybuch': 'an explosion',
    'młotek': 'a hammer hitting metal',
    'tkanina': 'cloth rustling',
}


def mel_bank(bins, mels, low, high, rate, scale):
    """Triangular filters, `bins` x `mels`: Slaney's (area 1, triangles in Hz) for CLAP, Kaldi's (in mel) for AST."""
    import numpy as np
    if scale == 'slaney':
        to_mel = lambda f: np.where(f < 1000, 3 * f / 200, 15 + np.log(np.maximum(f, 1e-9) / 1000) * 27 / math.log(6.4))
        to_hz = lambda m: np.where(m < 15, 200 * m / 3, 1000 * np.exp(math.log(6.4) / 27 * (m - 15)))
        edges = to_hz(np.linspace(to_mel(np.float64(low)), to_mel(np.float64(high)), mels + 2))
        at = np.linspace(0, rate // 2, bins)
    else:
        to_mel = lambda f: 1127 * np.log(1 + f / 700)
        edges = np.linspace(to_mel(low), to_mel(high), mels + 2)
        at = to_mel(np.linspace(0, rate // 2, bins))
    up = (at[:, None] - edges[None, :-2]) / np.diff(edges)[None, :-1]
    down = (edges[None, 2:] - at[:, None]) / np.diff(edges)[None, 1:]
    bank = np.maximum(0, np.minimum(up, down))
    return bank * (2 / (edges[2:] - edges[:-2])) if scale == 'slaney' else bank


def frames(x, size, hop):
    import numpy as np
    n = 1 + (len(x) - size) // hop
    return x[np.arange(size)[None, :] + hop * np.arange(n)[:, None]].astype(np.float64)


def clap_input(x):
    """10 s at 48 kHz: the sound repeated whole, then silence, as the model was trained; 1001 x 64 in dB."""
    import numpy as np
    n = 480_000
    x = np.tile(x[:n], n // min(len(x), n))
    x = np.pad(np.pad(x, (0, n - len(x))), 512, mode='reflect')
    power = np.abs(np.fft.rfft(frames(x, 1024, 480) * np.hanning(1025)[:-1])) ** 2
    mel = np.maximum(1e-10, power @ mel_bank(513, 64, 50, 14_000, 48_000, 'slaney'))
    return (10 * np.log10(mel)).astype(np.float32)[None, None]


def ast_input(x):
    """Up to 10.24 s at 16 kHz in frames of 25 ms; 1024 x 128, the log mel put to the model's mean and spread."""
    import numpy as np
    f = frames(np.pad(x, (0, max(0, 400 - len(x)))), 400, 160)[:1024]
    f -= f.mean(1, keepdims=True)
    f = np.concatenate([f[:, :1] * 0.03, f[:, 1:] - 0.97 * f[:, :-1]], 1) * np.hanning(400)
    mel = (np.abs(np.fft.rfft(f, 512)) ** 2) @ mel_bank(257, 128, 20, 8000, 16_000, 'kaldi')
    log = np.log(np.maximum(mel, 1.192092955078125e-07))
    return ((np.pad(log, ((0, 1024 - len(log)), (0, 0))) + 4.2677393) / (4.5689974 * 2)).astype(np.float32)[None]


def load(path, rate):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True, stdin=subprocess.DEVNULL).stdout
    x = np.frombuffer(raw, np.float32)
    return x / max(float(np.abs(x).max()), 1e-6) * 0.7


def self_test():
    """A pure tone must land in the mel band that holds its frequency, in both inputs, and the shapes be the models'."""
    import numpy as np
    for make, rate, shape, bank in ((clap_input, 48_000, (1, 1, 1001, 64), mel_bank(513, 64, 50, 14_000, 48_000, 'slaney')),
                                    (ast_input, 16_000, (1, 1024, 128), mel_bank(257, 128, 20, 8000, 16_000, 'kaldi'))):
        for tone in (440, 3000):
            got = make(np.sin(2 * np.pi * tone * np.arange(rate) / rate).astype(np.float32))
            assert got.shape == shape, got.shape
            band = int(got.reshape(shape[-2:])[40].argmax())
            centre = float(np.linspace(0, rate / 2, len(bank))[bank[:, band].argmax()])
            assert abs(centre - tone) < 0.06 * tone + 32, (make.__name__, tone, centre)
    assert len(set(DESCRIPTIONS.values())) == len(DESCRIPTIONS)
    print('ok')


def paths_of(names):
    out = []
    for name in names:
        if os.path.isfile(name):
            out.append(name)
            continue
        found = sorted(f for f in os.listdir(AUDIO) if f.startswith(name) and f.endswith('.ogg'))
        if not found:
            sys.stderr.write(f'sluch: nie ma pliku ani nagrania „{name}”\n')
            sys.exit(2)
        out += [os.path.join(AUDIO, f) for f in found]
    return out


def listen(names, extra):
    import numpy as np, onnxruntime as ort
    from tokenizers import Tokenizer
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    session = lambda p: ort.InferenceSession(f'{MODELS}/{p}', opts)
    words = {**DESCRIPTIONS, **{e: e for e in extra}}
    unit = lambda v: v / np.linalg.norm(v)
    tok, text = Tokenizer.from_file(f'{MODELS}/clap/tokenizer.json'), session('clap/text.onnx')
    tok.no_padding()
    texts = np.stack([unit(text.run(None, {'input_ids': np.array([tok.encode(w).ids], np.int64)})[0][0]) for w in words.values()])
    clap, ast = session('clap/audio.onnx'), session('ast/m.onnx')
    labels = json.load(open(f'{MODELS}/ast/config.json'))['id2label']
    for p in paths_of(names):
        s = 100 * (texts @ unit(clap.run(None, {'input_features': clap_input(load(p, 48_000))})[0][0]))
        share = np.exp(s - s.max()) / np.exp(s - s.max()).sum()
        logits = ast.run(None, {'input_values': ast_input(load(p, 16_000))})[0][0]
        near = ', '.join(f'{list(words)[i]} {share[i] * 100:.0f}%' for i in np.argsort(-s)[:3])
        heard = ', '.join(f'{labels[str(i)]} {100 / (1 + math.exp(-logits[i])):.0f}%' for i in np.argsort(-logits)[:4])
        print(f'{os.path.basename(p)}\n  CLAP: {near}\n  AST:  {heard}')


def main(argv):
    if '--help' in argv or '-h' in argv:
        return print(HELP, end='')
    if not argv:
        return self_test()
    names, extra = [], []
    rest = iter(argv)
    for a in rest:
        if a == '--opis':
            extra.append(next(rest, ''))
        else:
            names.append(a)
    if not names or '' in extra or any(n.startswith('--') for n in names):
        sys.stderr.write(HELP)
        sys.exit(2)
    if not os.path.exists(f'{MODELS}/gotowe'):
        sys.stderr.write('sluch: brak modeli w /opt/sluch, instaluje je skrypt startowy środowiska chmurowego\n')
        sys.exit(3)
    if os.path.realpath(sys.prefix) != os.path.realpath(f'{MODELS}/v'):
        os.execv(VENV, [VENV, '-I', os.path.abspath(__file__), *argv])
    listen(names, extra)


if __name__ == '__main__':
    main(sys.argv[1:])
