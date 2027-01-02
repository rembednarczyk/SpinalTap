p='/home/user/SpinalTap/.claude/worktrees/upadki/tools/animations/src/porownaj/film/shots.ts'
s=open(p).read()
a=s.index('/** Shot dead (`--upadki`'); b=s.index('/** A joint of the figure at a picture')
new='''/**
 * Shot dead (`--upadki`, ADR-0145 stage 5b, ADR-0148), three columns: from four sides, on the walk and crouched, as the game plays it, the hard
 * places four times slower. The cross is where the figure died: a fall goes up to 1,5 m from it, and the head half a metre further.
 */
const BACKWARDS = whole([5.6, 1.7, -0.8], [0, 0.72, -0.8]);
/** The same of one that falls ahead. */
const AHEAD = whole([5.6, 1.7, 0.85], [0, 0.72, 0.85]);
/** From ahead, of one that falls to its left and to its right. */
const [LEFT, RIGHT] = [whole([-0.3, 1.9, 5.6], [-0.7, 0.72, 0]), whole([0.3, 1.9, 5.6], [0.7, 0.72, 0])];
export const FALL_SHOTS: readonly Shot[] = [
  { take: "upadek-stoi-tyl-glowa", who: "kaito", name: "Kaito, w głowę od tyłu", from: -0.3, seconds: 3.6, slow: 1, camera: AHEAD },
  { take: "upadek-stoi-tyl-tulow", who: "mori", name: "Mori, z tyłu", from: -0.3, seconds: 3, slow: 1, camera: AHEAD },
  { take: "upadek-stoi-prawo-tulow", who: "kaito", name: "Kaito, z prawej", from: -0.3, seconds: 3, slow: 1, camera: LEFT },
  { take: "upadek-stoi-lewo-tulow", who: "hana", name: "Hana, z lewej", from: -0.3, seconds: 3, slow: 1, camera: RIGHT },
  { take: "upadek-stoi-przod-tulow", who: "kaito", name: "Kaito, z przodu", from: -0.3, seconds: 2.8, slow: 1, camera: BACKWARDS },
  { take: "upadek-chod-przod-tulow", who: "ganger", name: "ganger w chodzie, z przodu", from: -0.5, seconds: 3, slow: 1, camera: BACKWARDS },
  { take: "upadek-chod-tyl-tulow", who: "hana", name: "Hana w chodzie, z tyłu", from: -0.5, seconds: 3, slow: 1, camera: AHEAD },
  { take: "upadek-kucki-przod-glowa", who: "kaito", name: "Kaito w kucki, w głowę", from: -0.3, seconds: 2, slow: 1, camera: AHEAD },
  { take: "upadek-chod-przod-tulow", who: "kaito", name: "Kaito w chodzie, stopy, 4 razy wolniej", from: -0.1, seconds: 1.5, slow: 4, camera: whole([4.4, 0.9, -0.5], [0, 0.5, -0.5]) },
  { take: "upadek-kucki-prawo-tulow", who: "kaito", name: "Kaito w kucki, z prawej", from: -0.3, seconds: 2, slow: 1, camera: LEFT },
  { take: "upadek-kucki-przod-tulow", who: "kaito", name: "Kaito w kucki, z przodu", from: -0.3, seconds: 2, slow: 1, camera: BACKWARDS },
  { take: "upadek-kucki-prawo-tulow", who: "kaito", name: "Kaito w kucki, z prawej, 4 razy wolniej", from: -0.05, seconds: 1, slow: 4, camera: whole([-0.2, 1.2, 4], [-0.45, 0.45, 0]) },
];

'''
s=s[:a]+new+s[b:]
open(p,'w').write(s)
