"""Zapisuje obraz gry (1024 x 1024 z przezroczystością) i linie światła jako dane TS."""
import json
from PIL import Image
R='../../../packages'; Image.open('g/mural-tex-pelny.png').resize((1024,1024),Image.LANCZOS).save(f'{R}/app/public/textures/mural-bronka.png',optimize=True)
q=json.load(open('g/maluj.json')); l=json.load(open('g/linie.json')); f=lambda P:'['+', '.join(f'[{x:.2f}, {y:.2f}]' for x,y in P)+']'
open(f'{R}/engine/src/renderer/mapcity/facade2077/mural-lines.generated.ts','w').write(f"""/** Written by `tools/blender/patronka/zrob.sh`: the patron saint's picture on the clinic (ADR-0143 P4), in world metres (x, y). */
export const MURAL_PICTURE = {{ x: {q['x0']:.3f}, y: {q['y0']:.3f}, wide: {q['w']}, high: {q['h']} }} as const;
export const MURAL_ARM: readonly (readonly [number, number])[] = {f(l['proteza'])};
export const MURAL_HAIR: readonly (readonly [number, number])[] = {f(l['wlosy'])};
export const MURAL_CRACK: readonly (readonly [number, number])[] = {f(l['pekniecie'])};
/** Where the finger and the thumb hold the needle. */
export const MURAL_GRIP = [{l['chwyt'][0]:.3f}, {l['chwyt'][1]:.3f}] as const;
""")
