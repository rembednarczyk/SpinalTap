"""The looks with files of their own (`city_vehicle_looks`, ADR-0058, the user's decision of 4.12 "option 3"): their
sources and the options of their bake, one entry per look. Data, as `city_vehicles.VEHICLES` is: the measures of each
car on its fitted body (metres, front +z, ground y = 0, the driver's side +x, the game's left), taken from the source
seen side on and in sections, and the real car's (its height, its cabin's plan).
"""

import os
import re


def _faction_colour(faction):
    """A faction's colour (0..1 RGB) from the engine's `FACTION_COLORS` (packages/engine/src/renderer/faction-colors.ts)."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'packages', 'engine', 'src', 'renderer', 'faction-colors.ts')
    found = re.search(faction + r': "#([0-9a-fA-F]{6})"', open(path, encoding='utf-8').read())
    if not found:
        raise SystemExit(f'no colour of {faction} in {path}')
    return tuple(int(found.group(1)[k:k + 2], 16) / 255 for k in (0, 2, 4))


PORSCHE = ('sketchfab-porsche-911-930-turbo', 'free_1975_porsche_911_930_turbo.glb')
DATSUN = ('sketchfab-datsun-240k-gt', 'free_1972_datsun_240k_gt.glb')

# key, body, source, options
#   roles: material -> role of the palette versions ('lamp': headlight ahead, taillight behind, its housing trim)
#   drop: materials left out; above: pieces reaching above this height (source units) left out (an aerial)
#   wheel: the tyre's and the rim's materials (rebuilt); coat: the clear coat whose map shades the body's cell
#   lens: (material, count): the lamps' clear glass, its largest pieces kept as the headlights' self-lit glass
#   (the reflectors behind face every way), the smaller ones (indicators, fog lamps) the windows' dark glass: lit
#   they shone by day, left out their chrome reflectors showed as white specks on the bumper (4.12)
#   (the close-up's lamp material in their boxes, the reflectors, on the dark glass too whatever its `speck`:
#   at 1e-3 they shone as two white blotches under the bumper, the review of #1361)
#   shell: (material, lowest y, width): the source's stand-in for a cabin, a closed black box from the belt to the
#   roof (its pieces of that material wholly above the lowest y and wider than the width), left out: it would cross
#   the driver at her chest
#   height: the body's height (m), the real car's; else in proportion to the length
#   seat: the driver's hips (`driverSeat` of the body in core, x mirrored: the file's +x is the game's left);
#   cabin: the built cabin's sizes on the fitted body (`city_vehicle_cabin`); cabin_drop: (material, lo, hi) or a
#   list of them: the source's own cabin pieces wholly in that box (fitted frame) left out, the built one in their place
#   cells: material or drawn part -> (x, y, w, h) texels of the skin, code, gain; budget: material -> triangles
#   door: the driver's door seen from its side in the fitted frame, convex parts of (z, y) counter-clockwise: the hull
#   of the source's own door's pieces (its panel, its glass, its mirror), each piece going whole to the door or the
#   body (`city_vehicle_doors` `own`, 6.12); side: x past which the driver's side's skin lies (the file's +x, the
#   game's left)
# Options of a source with no textures (the Datsun's, flat colours only), and of its wheels:
#   coat: None: the body's cell flat (`city_vehicle_atlas.BODY`); flat: cell -> its flat colour over
#   `city_vehicle_looks.FLAT`; glow_at: cell -> the texel value from which it shines, over `GLOW_AT`
#   lamp_rear: the role of the lamp material's glass facing back (default 'taillight'; the Datsun's clear inner rear
#   lenses are its reversing lamps, unlit: 'trim-light')
#   axles: the four wheels on two axles (each pair's axle at its middle: a steered source wheel's box is off its hub)
#   hub: the source's pieces wholly within a wheel (its centre, nuts, brake) left out with the wheel
#   rim: 'source': the wheel's face drawn from the source's own wheel (`city_vehicle_rim`), else the Fuchs rim
#   speck, layers, min_closed: the parts left out of the close-up and the closed ones' fewest triangles
#   (`city_vehicle_simplify`)
#   split: name -> (material, lo, hi): the pieces wholly in the box under a name with its own role and budget
#   lamps: round lamps rebuilt as discs where the source's were (`city_vehicle_lamps`)
#   lite_height: the weight of the corners' height in the phone's simplification (its roof's crown kept)
#   hi: the close-up's own options over the near versions' (the user's decision of 4.12: some 12 thousand triangles):
#   its `budget`, `speck`, `min_closed` (`city_vehicle_simplify`) and `lamp_segments` (`city_vehicle_lamps`)

# The 930's cabin on its fitted body (`city_vehicle_cabin`, measured on the body 1.31 m high): the floor and the
# door cards' plane (the sides' skin at 0.72-0.75 m), the belt, the door's run, the toe board and the firewall
# before the front arches, the rear seats' front and the parcel shelf under the rear window (its foot at 0.96 m),
# the dashboard's profile (z, y) from under the windscreen's foot (0.68 m, 0.89 m) to the firewall, the gauges'
# middle, the gear lever, the steering wheel (centre y, z, radius 0.19 m as the 930's 380 mm, tilt), the cushion,
# the seat back's recline as the game's driver lies (`car-seat-pose.ts`), the roof's outside over the cabin. The seat's
# room after the user's decision of 18.12 (G-1557: the driving pose's heel 17.5 cm under her hips at 0.33 m): the
# floor 0.135 m (0.148 m on the sedan's body, which stretches the close-up 1.0976 times up and along: her heel 0.8 cm
# over it), the cushion 0.185 m (0.196 m under her hips with its front's lift), the toe board from 0.66 m along, ahead
# of her soles (at 0.5 m her heel stood 8 cm in it). Before it the floor 0.12 m, the cushion 0.195 m (at first 0.21:
# its front 15 cm ahead of her hips came 0.26 m high on the sedan's body, 7 cm under them, the test's 8 cm; verifier
# of PR #1352). The A-pillar's trim (`pillar`: the band the pillar shows from the
# seat, its rear and front edges at the foot and the head, x, y, z): measured from the eye on the close-up of 12
# thousand triangles (the door's frame's lining and the windscreen's seal; the coordinator's review of 4.12).
PORSCHE_CABIN = {
    'floor': 0.135, 'side': 0.68, 'belt': 0.86, 'sill': 0.29, 'door': (-0.44, 0.67), 'toe': 0.66, 'firewall': 0.78,
    'rear_seat': -0.62, 'parcel': (-1.3, 0.9), 'dash': [(0.68, 0.875), (0.5, 0.875), (0.445, 0.865), (0.432, 0.855), (0.44, 0.6), (0.6, 0.55), (0.78, 0.55)],
    'gauges': 0.8, 'gear': 0.15, 'wheel': (0.74, 0.31, 0.19, 25), 'cushion': 0.185, 'recline': 35,
    'roof_z': [-0.7, -0.4, -0.1, 0.18], 'roof_y': [1.247, 1.295, 1.31, 1.297],
    'pillar': ((0.639, 0.9, 0.41), (0.51, 1.235, 0.105), (0.587, 0.9, 0.44), (0.497, 1.235, 0.135)),
    # Lublin 2077's navigation screen where the 930's radio sits, in the dash's middle under the gauges, as restomods
    # fit theirs (`city_vehicle_cabin._nav`): across, height, 16 x 10 cm (the cell's 1.6 to 1), its face 1.8 cm proud of
    # the dash (z 0.438 at its height), its bezel 2 cm deep, into the dash. At first 20 x 12.5 cm at 0.72 m: its corner
    # 3.3 cm from the rightmost gauge's middle (radius 4.2 cm), its bezel through the drum (verifier of #1366); now
    # its top 3.8 cm under that gauge's foot (`city_vehicle_cabin.nav_clearance`).
    'nav': (0.0, 0.67, 0.16, 0.1, 0.42, 0.02),
}

# The 930's Lublin 2077 accents (the user's decision of 4.12, "porsche dostaje cyberpunkowe akcenty";
# `city_vehicle_accents`): a restomod, its shape the source's.
#   led: LED strips, a material's triangles with their middle in a box (`mirror`: and its mirror across x = 0) split
#   `depth` in from their lowest along `axis`: the rockers' paint between the arches (0.14-0.31 m up), their
#   lowest 4 cm (the black trims over them too few triangles: 0.006 m2 of LED, unseen in the shots of 4.12), and
#   the whale tail's rubber lip, its rearmost 5 cm (its trailing edge across the car)
#   plate: the number plates' material, lit, "LU 2077" (Lublin's letters) in the close-up
#   livery: the faction's stripe along the sides' paint (outward, off the middle by `min_x`, facing out by
#   `facing`): its band's heights (over the rocker's trim, under the door's handle), its ends along z leaning
#   `slant` (m along per m up, the top forward), the window of the close-up's projection (z, y)
#   colour: the stripe's, Hebi's green (the street gang's, `jacket-hebi` of packages/engine/src/renderer/loadout.ts:
#   the gang holds the car wash's yard), read from the engine's `FACTION_COLORS` (one source: the close-up's skin and
#   the palette's versions' swatch `wall`, which the engine tints to it, `VehicleVariant.livery`); every 930 of the
#   city wears it, in Tessen's ground too (a district's colours a possible change); roles: the accents' swatches in
#   the palette's versions
PORSCHE_ACCENTS = {
    'led': [{'material': 'paint', 'box': ((0.6, 0.1, -0.65), (1.0, 0.3, 0.8)), 'mirror': True, 'axis': (0, 1, 0), 'depth': 0.04},
            {'material': '930_plastics', 'box': ((-0.6, 0.8, -2.0), (0.6, 1.0, -1.66)), 'axis': (0, 0, 1), 'depth': 0.05}],
    'plate': 'plate',
    'livery': {'material': 'paint', 'band': (0.36, 0.44), 'z': (-1.72, 1.78), 'slant': 0.5, 'min_x': 0.55, 'facing': 0.35,
               'window': ((-2.1, 2.1), (0.05, 0.95))},
    'colour': _faction_colour('hebi'),
    'roles': {'led': 'neon-cyan', 'plate': 'win-white', 'livery': 'wall'},
}

# The 240K GT's cabin (the Skyline C110 hardtop, "Kenmeri") on its fitted body, measured on the sedan's (1.82 x 4.5 m,
# 1.37 m high) and carried to its own (`datsun`, 1.63 x 4.46 m, the user's decision of 4.12) by the fit's scales, 1.63 /
# 1.82 across and 4.46 / 4.5 along, the heights as they were (`height`): the source's door skin inside at 0.675 m (0.605
# on its own body), its belt at 0.91 m, its sills' top 0.29 m, the windscreen's foot (0.81 m, 0.92 m), the roof's
# outside 1.33-1.36 m, the rear window's foot (-1.8 m, 1.04 m). A deeper dashboard than
# the 930's under the longer bonnet, the speedometer and the tachometer before the driver and two small gauges toward
# the middle (`dials`: dx from the driver, radius, segments), a bench at the back. The floor 0.145 m and the cushion
# 0.185 m (0.196 m under her hips with its front's lift; G-1557, the user's decision of 18.12: the driving pose's heel
# 17.5 cm under her hips, 1.1 cm over the floor; before it 0.17 m and 0.22 m), the source's floor pan left out of the
# close-up (`hi`'s `cabin_drop`: at 0.2 m it stood over the built floor), the source's headliner and pillars' trims kept, the
# A-pillar's trim over its door's chrome frame as the 930's (`pillar`, measured the same way; its rear edge 1.5 cm
# further back, past the frame's chrome; its foot 6 cm lower along the same line, behind the dash's top, where the
# frame's chrome showed under it).
DATSUN_CABIN = {
    'floor': 0.145, 'side': 0.591, 'belt': 0.9, 'sill': 0.29, 'door': (-0.436, 0.694), 'toe': 0.714, 'firewall': 0.971,
    'rear_seat': -0.714, 'parcel': (-1.388, 0.97),
    'dash': [(0.793, 0.895), (0.545, 0.895), (0.476, 0.885), (0.461, 0.875), (0.466, 0.62), (0.634, 0.57), (0.971, 0.57)],
    'gauges': 0.815, 'dials': [(-0.29, 0.036, 8), (-0.2, 0.036, 8), (-0.075, 0.062, 10), (0.075, 0.062, 10)],
    'gear': 0.198, 'wheel': (0.74, 0.307, 0.19, 25), 'cushion': 0.185, 'recline': 35,
    'roof_z': [-1.09, -0.793, -0.396, 0.0, 0.297], 'roof_y': [1.291, 1.349, 1.363, 1.356, 1.327], 'headliner': False,
    'pillar': ((0.663, 0.87, 0.612), (0.536, 1.24, 0.233), (0.64, 0.87, 0.707), (0.504, 1.24, 0.319)),
}

LOOKS = [
    # Lionsharp Studios' 930 Turbo (CC-BY 4.0, the user's pack of 4.12) on the hatchback's body (4.1 m, the real car
    # 4.29 m), as high as the real car (1.31 m; its source in proportion would be 1.21 m).
    ('veh-porsche', 'hatchback', PORSCHE, {
        'roles': {'paint': 'paint', '930_plastics': 'trim', '930_chromes': 'metal', '930_lights': 'lamp', 'glass': 'glass-dark', 'black': 'dark', 'plate': 'trim-light',
                  '930_lights_refraction': 'headlight'},
        'drop': ('coat', 'material_0', '930_stickers', '930_wunderbaum'),
        'lens': ('930_lights_refraction', 2),
        'shell': ('black', 0.9, 1.2),
        'above': 1.6,
        'wheel': ('930_tire', '930_rim'),
        'coat': 'coat',
        'height': 1.31,
        'seat': (0.3675, 0.33, -0.2665),
        'cabin': PORSCHE_CABIN,
        # The source's seats' backs and steering wheel (black), under the rear-view mirror.
        'cabin_drop': ('black', (-0.5, 0.6, -0.5), (0.5, 1.09, 0.42)),
        'cells': {
            'paint': ((0, 0, 512, 512), 'tint', 1.0),
            '930_plastics': ((512, 0, 512, 512), 'lit', 1.25),
            'lamp': ((0, 512, 256, 256), 'glow', 1.0),
            'lamp-housing': ((256, 512, 256, 256), 'lit', 1.0),
            '930_chromes': ((512, 512, 256, 256), 'lit', 1.1),
            'wheel': ((768, 512, 256, 256), 'lit', 1.0),
            'glass': ((0, 768, 256, 256), 'lit', 0.55),
            'black': ((256, 768, 64, 64), 'lit', 1.0),
            'plate': ((320, 768, 64, 64), 'lit', 1.0),
            'tyre': ((384, 768, 64, 64), 'lit', 1.0),
            '930_lights_refraction': ((448, 768, 64, 64), 'glow', 1.0),
            'lamp-tail': ((512, 768, 256, 256), 'glow', 2.2),
            'gauge': ((768, 768, 128, 128), 'lit', 1.0),
            'leather': ((896, 768, 128, 128), 'lit', 1.0),
            'carpet': ((768, 896, 64, 64), 'lit', 1.0),
            'headliner': ((832, 896, 64, 64), 'lit', 1.0),
            # Lublin 2077's (`accents`): the screen and the plates lit whole (the letters dark), the LEDs flat cyan
            # (the palette's `neon-cyan`), the stripe's texels lit in the paint's tinted cell.
            'nav': ((256, 832, 128, 80), 'glow', 1.0),
            'plate-lit': ((384, 832, 128, 32), 'glow', 0.85),
            'led': ((384, 864, 32, 32), 'glow', 1.0),
            'livery': ((256, 960, 256, 64), 'tint', 1.0),
        },
        'flat': {'led': (0.0, 0.898, 1.0)},
        'glow_at': {'plate-lit': 0.5, 'nav': 0.0},
        'accents': PORSCHE_ACCENTS,
        'budget': {'paint': 780, 'black': 120, '930_plastics': 300, '930_chromes': 150, 'glass': 100, '930_lights': 150, 'plate': 12, '930_lights_refraction': 60},
        # The close-up's (12 thousand triangles, 4.12): most to the body, the bumpers' bellows and lips, the lamps; the parts
        # down to 3 x 3 cm kept (the door's handle, the wipers' arms).
        'hi': {'budget': {'paint': 4000, 'black': 500, '930_plastics': 2400, '930_chromes': 800, 'glass': 350, '930_lights': 800, 'plate': 40,
                          '930_lights_refraction': 200}, 'speck': 1e-3, 'cabin': {**PORSCHE_CABIN, 'detail': 2},
               # Decimated by Blender, the normals the surface's own split over 35 degrees (17.12: the source's were shreds).
               'blender': 35,
               # Its paint (the clear coat's map) and plastics darkened by their ambient occlusion (Cycles, 17.12).
               'ao': {'paint': 'coat', '930_plastics': '930_plastics'}},
        # The source's own door (6.12): its panel (its rear edge leaning forward, its lower corner round), its glass
        # under the A-pillar and its mirror, each the side view's hull of the source's pieces 4 mm out (convex parts).
        # At first a box 3 cm past the panel's front and its foot and 20 cm past its rear lower corner: slices of the
        # wing, the sill and the rear quarter came away with it (`city_vehicle_doors` `own`).
        'door': [[(-0.455, 0.802), (-0.436, 0.712), (-0.412, 0.631), (-0.379, 0.532), (-0.326, 0.401), (-0.304, 0.366), (-0.248, 0.317),
                  (-0.219, 0.309), (0.663, 0.29), (0.674, 0.435), (0.677, 0.673), (0.66, 0.79), (0.646, 0.808), (0.612, 0.831), (0.428, 0.865),
                  (-0.454, 0.863), (-0.458, 0.849)],
                 [(-0.529, 1.146), (-0.428, 0.847), (0.417, 0.849), (0.187, 1.118), (0.125, 1.183), (0.114, 1.188), (0.039, 1.193), (-0.181, 1.189),
                  (-0.327, 1.178)],
                 [(0.395, 0.931), (0.405, 0.84), (0.44, 0.79), (0.519, 0.789), (0.518, 0.842), (0.499, 0.939), (0.483, 0.949), (0.43, 0.945)]],
        'side': 0.55,
    }),
    # Karol Miklas's 1972 Datsun 240K GT (CC BY-SA 4.0, the user's pack of 4.12), a Skyline C110 hardtop with the
    # GT-R's riveted over-fenders, racing rims and rear louvres, on a body of its own (`datsun`, the real car's 4.46 x
    # 1.63 m, the user's decision of 4.12; on the sedan's it was 1.82 m wide, 12 % over): its whole width, the fender
    # mirrors', 1.63 m as its collision's, its height as on the sedan's (1.362 m in proportion to 4.5 m; the real car
    # 1.375 m), so that the cabin's heights stay. Its source has no textures: every cell flat but the drawn ones and
    # its own wheel's face.
    ('veh-datsun', 'datsun', DATSUN, {
        'roles': {'paint': 'paint', 'black_paint': 'trim', 'black_matte': 'dark', 'chrome': 'metal', 'glass': 'glass-dark',
                  'headlights': 'lamp', 'red_glass': 'taillight', 'orange_glass': 'fabric-amber', 'license': 'trim-light', 'lining': 'dark'},
        'drop': ('Plane.035__0', 'coat', 'stickers'),
        'above': -9.6,
        'wheel': ('tire', 'alloy'),
        'coat': None,
        'lamp_rear': 'trim-light',
        'axles': True,
        'hub': True,
        'rim': 'source',
        'height': 1.362,
        'seat': (0.342, 0.33, -0.29),
        'cabin': DATSUN_CABIN,
        # The source's floor, door cards, kick panels and rear quarters' trims (black, under the belt), and its floor
        # pan under the whole car (its tunnel stood through the built floor; from the street it is not seen).
        'cabin_drop': [('black_matte', (-0.681, 0.15, -1.189), (0.681, 0.95, 1.051)), ('black_matte', (-0.716, 0.1, -2.28), (0.716, 0.4, 2.28))],
        # Its headliner with the pillars' trims, the parcel shelf and the rear window's frame and louvres' struts.
        'split': {'lining': ('black_matte', (-0.699, 0.85, -1.804), (0.699, 1.36, 0.357))},
        # The four round headlamps, the outer tail lamps and the inner reversing lamps with their red middles
        # (`city_vehicle_lamps`: centre, radius, lens cell, role; the driver's side, mirrored; the outer tail lamps'
        # chrome cups, 24 cm square, go with them).
        'lamps': [((0.43, 0.62, 2.086), 0.068, 'lamp', 'headlight'), ((0.573, 0.62, 2.086), 0.068, 'lamp', 'headlight'),
                  ((0.573, 0.7, -2.185), 0.07, 'red_glass', 'taillight', {'reach': 0.18}),
                  ((0.358, 0.7, -2.18), 0.07, 'lamp-housing', 'trim-light', {'centre': (0.03, 'red_glass', 'taillight')})],
        'flat': {'license': (0.78, 0.8, 0.82), 'red_glass': (0.85, 0.08, 0.06), 'lamp': (1.0, 0.96, 0.85),
                 'lamp-housing': (0.55, 0.57, 0.6), 'lamp-tail': (0.85, 0.08, 0.06)},
        'glow_at': {'red_glass': 0.0, 'lamp': 0.0, 'lamp-tail': 0.0},
        'cells': {
            'wheel': ((0, 0, 256, 256), 'lit', 1.0),
            'gauge': ((256, 0, 128, 128), 'lit', 1.0),
            'leather': ((384, 0, 128, 128), 'lit', 1.0),
            'carpet': ((512, 0, 64, 64), 'lit', 1.0),
            'headliner': ((576, 0, 64, 64), 'lit', 1.0),
            'paint': ((0, 256, 128, 128), 'tint', 1.0),
            'black_paint': ((128, 256, 64, 64), 'lit', 1.0),
            'black_matte': ((192, 256, 64, 64), 'lit', 1.0),
            'chrome': ((256, 256, 64, 64), 'lit', 1.1),
            'glass': ((320, 256, 64, 64), 'lit', 0.55),
            'license': ((384, 256, 64, 64), 'lit', 1.0),
            'orange_glass': ((448, 256, 64, 64), 'lit', 1.0),
            'red_glass': ((512, 256, 64, 64), 'glow', 1.0),
            'lamp': ((576, 256, 64, 64), 'glow', 1.0),
            'lamp-housing': ((640, 256, 64, 64), 'lit', 1.0),
            'lamp-tail': ((704, 256, 64, 64), 'glow', 1.0),
            'tyre': ((768, 256, 64, 64), 'lit', 1.0),
            'plate': ((832, 256, 64, 64), 'lit', 1.0),
            'black': ((896, 256, 64, 64), 'lit', 1.0),
        },
        'budget': {'paint': 700, 'black_matte': 150, 'lining': 90, 'black_paint': 100, 'chrome': 200, 'glass': 100, 'headlights': 16, 'red_glass': 8, 'orange_glass': 20, 'license': 4},
        # The close-up's (12 thousand triangles, 4.12): most to the body, the chrome (bumpers, over-fenders' rims, window
        # frames) and the black trims; its parts down to 4.5 x 4.5 cm kept at 16 triangles at least (the over-fenders'
        # bolts, the door's handle, the wipers), the rebuilt lamps at 24 segments round.
        'hi': {'budget': {'paint': 4000, 'black_matte': 1000, 'lining': 400, 'black_paint': 600, 'chrome': 1700, 'glass': 350, 'headlights': 16,
                          'red_glass': 8, 'orange_glass': 80, 'license': 24}, 'speck': 2e-3, 'min_closed': 16, 'lamp_segments': 24,
               'cabin': {**DATSUN_CABIN, 'detail': 2},
               # The source's floor pan under the whole car, its top 0.402 m (the tunnel), past the box of `cabin_drop`
               # (0.4 m): in the close-up its floor stood at 0.2 m over the built one (G-1557); the near versions keep it.
               'cabin_drop': ('black_matte', (-0.716, 0.1, -2.28), (0.716, 0.41, 2.28)),
               # Decimated by Blender as the 930's (17.12), the normals the surface's own split over 35 degrees. No
               # occlusion: its source's UVs overlap (92 % of the paint's texels twice, from -1.2 to 2.0), no map of its own.
               'blender': 35, 'flat_cells': True},
        # Its parts under 12 x 12 cm left out (the grille's slats, its frame's strips, the bolts, the door's handle and
        # the fuel cap: a few triangles each, they came out as spikes), its lamps' lenses one of each three
        # (`city_vehicle_simplify`).
        'speck': 0.015,
        'min_closed': 8,
        'layers': True,
        # Its phone's version simplified with the corners' height weighing in (`city_vehicle_looks._lite`): its roof's
        # crown kept, 1.362 m against the near version's 1.365 (else 1.284, verifier of PR #1352).
        'lite_height': 2.0,
        # The source's own door (6.12): its panel with its shut faces (its front edge round over the arch, its rear on
        # the hardtop's quarter window's line) and its frameless glass under the A-pillar, each the side view's hull of
        # the source's pieces 4 mm out (convex parts). At first its panel's front was 4 cm short of the door's (its
        # front strip stayed in the opening) and its window's front 8 cm into the windscreen's side.
        'door': [[(-0.487, 0.705), (-0.477, 0.576), (-0.455, 0.429), (-0.426, 0.278), (-0.419, 0.258), (-0.411, 0.253), (0.734, 0.253),
                  (0.75, 0.31), (0.757, 0.41), (0.757, 0.591), (0.754, 0.651), (0.739, 0.803), (0.725, 0.86), (0.71, 0.87), (0.628, 0.877),
                  (-0.462, 0.926), (-0.478, 0.889), (-0.488, 0.805)],
                 [(-0.463, 0.924), (0.6, 0.881), (0.6, 0.892), (0.523, 0.975), (0.372, 1.124), (0.235, 1.245), (-0.091, 1.254), (-0.464, 1.252)]],
        'side': 0.493,
    }),
]
