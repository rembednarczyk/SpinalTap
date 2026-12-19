"""Tessen's patrol car on repulsors (ADR-0116 stage 2, `city_vehicle_hover`): its source and the options of its bake.
Data, as `city_vehicle_look_table.LOOKS` is. The measures are in the source's skin (texels of its 1024 base colour)
where they pick its parts, in the fitted frame (metres, front +z, the road under the car at its hover y = 0, the
driver's side +x, the game's left) where they place the bake's own.
"""

import os
import re

from city_vehicle_skin import BODY

HERE = os.path.dirname(os.path.abspath(__file__))


def _ts(path):
    return open(os.path.join(HERE, '..', *path.split('/')), encoding='utf-8').read()


def faction_colour(faction):
    """A faction's colour (0..1 RGB) from the engine's `FACTION_COLORS` (packages/engine/src/renderer/faction-colors.ts)."""
    found = re.search(faction + r': "#([0-9a-fA-F]{6})"', _ts('packages/engine/src/renderer/faction-colors.ts'))
    if not found:
        raise SystemExit(f'no colour of {faction} in faction-colors.ts')
    return tuple(int(found.group(1)[k:k + 2], 16) / 255 for k in (0, 2, 4))


def faction_colours(name):
    """A list of colours of the engine's faction palette by its constant's name (`TESSEN_LIGHTS`), as `faction_colour`."""
    found = re.search(name + r'[^=]*= \[([^\]]*)\]', _ts('packages/engine/src/renderer/faction-colors.ts'))
    if not found:
        raise SystemExit(f'no {name} in faction-colors.ts')
    return [tuple(int(h[k:k + 2], 16) / 255 for k in (0, 2, 4)) for h in re.findall(r'"#([0-9a-fA-F]{6})"', found.group(1))]


def hover_spec():
    """The repulsors of `TESSEN_HOVER` (packages/core/src/world/hover-spec.ts): the pods' undersides from the centre
    of mass (x, y, z; the core's x to the driver's right) and the hover: one source for the drawn pods and the
    physics' (ADR-0116 §1, the drawing and the body of one shape)."""
    src = _ts('packages/core/src/world/hover-spec.ts')
    block = src[src.index('export const TESSEN_HOVER'):]
    pods = [tuple(float(v) for v in m) for m in re.findall(r'\{ x: (-?[\d.]+), y: (-?[\d.]+), z: (-?[\d.]+) \}', block)[:4]]
    hover = float(re.search(r'hover: ([\d.]+)', block).group(1))
    return pods, hover


# Karol Miklas's Merc Hovercar (CC BY-SA 4.0, the user's pack of 4.12): a Mercedes SLS AMG coupe whose wheels are
# four pods with turbines and glass rings, one skin for the whole car (1024 texels), its cabin only painted on the
# glass.
MERC = ('sketchfab-merc-hovercar', 'free_merc_hovercar.glb')

# The source's skin by region, (u0, v0, u1, v1) texels: the first that holds a triangle's UV centre names its part;
# the rest by its material and colour (`city_vehicle_hover.source`).
REGIONS = [
    ('glass', (640, 435, 1000, 640)),        # the windscreen, the cabin painted on it
    ('glass', (630, 585, 700, 800)),         # the side windows
    ('glass', (935, 585, 1005, 800)),
    ('glass', (650, 868, 965, 1000)),        # the rear window
    ('stud', (872, 648, 902, 676)),          # the small lamps' housings (their caps the clear material)
    ('headlamp', (700, 625, 920, 715)),      # the headlamps' eyes (the mirrors' heads too: by place, `MIRRORS`)
    ('taillamp', (450, 870, 630, 915)),      # the rear's light bar
    ('taillamp', (618, 840, 662, 935)),      # its red ends at the wings
    ('taillamp', (955, 840, 1000, 935)),
    ('grille', (640, 815, 1000, 870)),       # the chrome grille bar
    ('under', (815, 10, 1010, 425)),         # the floor pan
    ('pod', (490, 170, 665, 340)),           # the pods' turbines, discs and tyre-like housings
    ('lamps', (625, 250, 765, 390)),         # the small lamps' chart (indicators, reflectors)
    ('bumper', (165, 10, 465, 112)),         # the front bumper's grille and lip
    ('bumper', (165, 905, 465, 1010)),       # the rear diffuser
]
# The headlamps' region's pieces behind this (source z): the mirrors' heads, body colour.
MIRRORS = 0.45
# Pieces left out by their UV centre (texels): the number plates ("ROCK ON") and the brand's stars (no brands).
DROP = [(430, 95, 580, 140), (800, 690, 840, 795)]
# The lamps by place in the source's frame (its middle across at `SOURCE_MID_X`): (|x| from the middle, y, z) boxes,
# the headlamps' bowls with their lenses and the tail lamps' lenses (the clear material's caps there are the lights).
SOURCE_MID_X = 0.0187
HEADLAMPS = ((0.18, -0.09, 0.5), (0.36, 0.02, 0.75))
TAILLAMPS = ((0.15, -0.05, -1.0), (0.36, 0.08, -0.75))
# The brand's stars drawn in the skin, painted over with what is round them: (u, v, radius) texels (the bonnet's, the
# boot lid's, its ring some 20 texels across round (312, 897), and the third's).
STARS = [(310, 122, 13), (312, 897, 13), (812, 842, 22)]
# The paint's pale highlights (the boot lid's round and under its star, the cream along the panels' edges): the
# source's yellow washed out to a cream or a white, bright, warm or grey, its saturation under `is_paint`'s 0.35, in
# islands of fewer than `island` texels (8-connected), joined to the paint (grown from it texel by texel, `reach`
# steps at most) but in the boxes `keep` (texels); the skin's paint too (not the parts', so the versions' triangles
# stay as they are). The source's white parts stay its white (#1378): the sills (some 3100 texels) and the front
# bumper's corners (800) as larger islands; its lip and the rims of its vents, in islands of every size, in `keep`
# (the front bumper's region of `REGIONS`).
PALE = {'saturation': 0.35, 'grey': 0.08, 'value': 0.5, 'island': 200, 'reach': 64, 'keep': [(165, 10, 465, 112)]}

# The parts' roles in the palette's versions (`city_kit_palette.SWATCHES`); a pod's dark texels its `tyre`.
ROLES = {'paint': 'paint', 'mirror': 'paint', 'glass': 'glass-dark', 'headlamp': 'headlight', 'taillamp': 'taillight', 'grille': 'metal',
         'under': 'dark', 'pod': 'metal', 'pod-dark': 'tyre', 'lamps': 'trim-light', 'bumper': 'trim', 'dark': 'dark', 'trim': 'trim',
         'ring': 'neon-cyan', 'marker': 'neon-cyan', 'stud': 'trim', 'lens-head': 'headlight', 'lens-tail': 'taillight'}
# The near versions' triangles (as the Porsche's and the Datsun's: some 2500, the phone 350, the far some 150).
NEAR, LITE = 2500, 350
# The phone's version (`city_vehicle_hover_lods`): the pieces it leaves out, smaller than this across (m), by part
# ('' the rest's; of the pods only their housings, their turbines and discs inside them, 0.45 m, left out); each
# pod's housing's triangles; its lamps' and rings' shares; the sills' LEDs' (the decal's, spared off the rest).
SPECK = {'': 0.1, 'pod': 0.6}
LITE_POD = 16
LITE_LAMPS = {'headlight': 10, 'taillight': 10, 'neon-cyan': 24}
LITE_LEDS = 16
LITE_CLUSTER = 3
# The close-up's budget per part (12 thousand at most, the user's decision of 4.12): most to the body and the pods.
HI = {'paint': 3400, 'mirror': 260, 'glass': 260, 'headlamp': 260, 'taillamp': 120, 'grille': 360, 'under': 160, 'pod': 2000, 'pod-dark': 900,
      'lamps': 120, 'bumper': 520, 'dark': 520, 'trim': 420, 'ring': 300, 'marker': 220, 'stud': 160, 'lens-head': 200,
      'lens-tail': 120}

# Tessen's colours (ADR-0116 §7, question 8): the paint and the lights from the engine's faction palette.
PAINT = faction_colour('tessen')
# The skin's paint texels: the body's grey of the street's cars' skins (`city_vehicle_skin.BODY`, 0.6) times the
# panels' shading. The engine tints it with the paint as seen (Tessen's navy, as a civilian car's `PAINTS`), the near
# versions' palette swatch `paint` (#c8ccd4) too: the light's and the outline's headroom the other cars have.
PAINT_GREY = (BODY, BODY, BODY)

# The light bar on the roof: across (m), along, its least height over the roof's crown, the gap between its halves;
# red on the driver's side (+x, the game's left), cyan on the other. Its top no higher than the body's roof
# (`VEHICLE_SIZE`, 1.88 m): a slim bar where the roof has fallen enough ahead of its crown.
BAR = {'width': 0.92, 'depth': 0.15, 'rise': 0.045, 'gap': 0.04, 'top': 1.88}
# The LED strip along the sills (`city_vehicle_accents.leds`): the sills' skirt between the pods, its lowest 4 cm.
LED = {'material': 'trim', 'box': ((0.75, 0.7, -0.7), (1.2, 0.95, 0.62)), 'mirror': True, 'axis': (0, 1, 0), 'depth': 0.04}
# "TESSEN" on both doors: the window on the door's panel (z along, y up) its letters fill.
TEXT = {'word': 'TESSEN', 'z': (-0.47, 0.17), 'y': (1.1, 1.23), 'min_x': 0.8}

# The cabin (`city_vehicle_cabin`) on the fitted body: the floor over the floor pan (0.73 m), the sills' tops under
# the door (1.0 m), the belt under the side window (1.5 m), the windscreen's foot (0.62 m, 1.52 m), the roof's outside
# over the cabin, a two-seater's shelf behind the seats. The seat's room as the street cars' after the user's decision
# of 18.12 (G-1557: the driving pose's heel 17.5 cm under her hips): the floor 0.185 m under her hips (her heel 1.1 cm
# over it), the cushion 0.145 m under them (0.135 m with its front's lift), the toe board from 0.64 m along, ahead of
# her soles (at 0.47 m her heel stood in it). Before it the floor 0.21 m under her hips, the cushion 0.875 m.
SEAT = (0.47, 1.01, -0.299)
CABIN = {
    'floor': 0.825, 'side': 0.74, 'belt': 1.5, 'sill': 1.0, 'door': (-0.6, 0.28), 'toe': 0.64, 'firewall': 0.75,
    'rear_seat': -0.72, 'parcel': (-1.0, 1.5),
    'dash': [(0.65, 1.48), (0.47, 1.48), (0.41, 1.47), (0.4, 1.46), (0.41, 1.22), (0.57, 1.17), (0.75, 1.17)],
    'gauges': 1.41, 'gear': 0.12, 'wheel': (1.42, 0.28, 0.19, 25), 'cushion': 0.865, 'recline': 35,
    'roof_z': [-1.0, -0.6, -0.2, 0.0, 0.2], 'roof_y': [1.86, 1.88, 1.87, 1.82, 1.73], 'detail': 2,
}
# The driver's door (gull-winged on the SLS, opened upward by the engine as every close-up's): its panel under the
# side window, from behind the front pod to the rear quarter's sweep, and its window under the roof's rail.
DOOR = [[(-0.6, 1.01), (0.3, 1.01), (0.3, 1.5), (-0.88, 1.5), (-0.82, 1.17)],
        [(-0.88, 1.5), (0.25, 1.5), (-0.1, 1.8), (-0.86, 1.82)]]
DOOR_SIDE = 0.7
