/** Written by `tools/blender/patronka/zrob.sh`: the patron saint's picture on the clinic (ADR-0143 P4), in world metres (x, y). */
export const MURAL_PICTURE = { x: 322.520, y: 5.400, wide: 4.26, high: 6.12 } as const;
/** The wall between the windows' frames the picture is on (x from and to, y from and to). */
export const MURAL_PATCHES: readonly (readonly [number, number, number, number])[] = [[322.52, 323.17, 8.44, 9.3], [322.52, 323.17, 11.22, 11.5], [323.17, 324.6, 5.5, 11.5], [324.6, 326.3, 8.44, 9.3], [324.6, 326.3, 11.22, 11.5], [326.3, 326.62, 6.6, 11.5]];
export const MURAL_ARM: readonly (readonly [number, number])[] = [[325.17, 9.49], [325.36, 9.41], [325.50, 9.24], [325.82, 9.03], [326.13, 8.94], [326.19, 8.54], [326.17, 8.36], [325.97, 8.25], [325.51, 8.20], [324.53, 8.23], [324.27, 7.94], [324.11, 7.19], [324.05, 7.23], [324.07, 7.80], [323.85, 7.29], [323.70, 7.35], [323.84, 7.78], [323.57, 7.33], [323.42, 7.17], [323.38, 7.21], [323.42, 7.39], [323.70, 7.92], [323.66, 7.96], [323.45, 7.90], [323.31, 8.10], [323.46, 8.49], [323.77, 8.66], [324.11, 8.69], [324.24, 8.59], [324.36, 8.59], [324.81, 8.81], [324.69, 9.01], [324.71, 9.17], [324.84, 9.34], [325.16, 9.49]];
export const MURAL_HAIR: readonly (readonly [number, number])[] = [[323.54, 10.21], [323.52, 10.37], [323.53, 10.58], [323.56, 10.70], [323.62, 10.80], [323.76, 10.92], [323.95, 11.00], [324.20, 10.99], [324.29, 10.95], [324.43, 10.84], [324.58, 10.61], [324.60, 10.53], [324.57, 10.09], [324.52, 9.99]];
export const MURAL_CRACK: readonly (readonly [number, number])[] = [[323.55, 7.42], [323.70, 7.16], [323.60, 6.92], [323.86, 6.66], [323.74, 6.38], [323.95, 6.10], [323.84, 5.82], [323.97, 5.60]];
/** Where the finger and the thumb hold the needle. */
export const MURAL_GRIP = [323.380, 8.218] as const;
/** The lit ring of her lens: its middle, its radii. */
export const MURAL_LENS = { x: 324.435, y: 10.07, r: [0.066, 0.118] } as const;
