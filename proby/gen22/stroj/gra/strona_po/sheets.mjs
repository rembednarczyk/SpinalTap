import * as S from "../../ocena-wykonanie/strona/sheets.mjs";
import * as B from "../strona/sheets.mjs";
export const far = B.far;
export const sheets = { ...B.sheets, ...S.sheets };
const c = sheets.bieg.cells[6];
const k = (a, n, d = 1.5) => ({ ...sheets.bieg.cells[0], pos: { x: Math.sin(a * Math.PI / 180) * d, y: 0.95, z: Math.cos(a * Math.PI / 180) * d }, target: { x: 0, y: 0.8, z: 0 }, steps: n });
sheets.reka = { w: 400, h: 400, cols: 6, day: 1, cells: [k(150, 31), k(180, 31), k(120, 31), k(90, 31), k(-90, 31), k(-150, 31)] };
sheets.kabura = { w: 400, h: 500, cols: 3, day: 1, cells: [sheets.bron.cells[3], { ...sheets.bron.cells[3], pos: { x: -0.5, y: 1.15, z: 1.6 }, target: { x: -0.1, y: 0.95, z: 0 } }, { ...sheets.bron.cells[3], pos: { x: -0.7, y: 1.15, z: -1.5 }, target: { x: -0.1, y: 0.95, z: 0 } }] };
