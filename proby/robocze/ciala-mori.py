p='packages/app/src/arena/situations.ts'
s=open(p).read()
s=s.replace("  /** A car of hers: in by",'''  smierc: {
    seed: 7,
    start: { x: -4, z: 0, yaw: AT_HIM },
    enemies: [{ type: "hebi_ganger", x: 0, z: 0, yaw: -EAST, health: 0.05 }],
    story: ARMED,
    acts: [
      { name: "cel", seconds: 0.4, hold: { aim: true }, tilt: AT_CHEST },
      { name: "strzal", seconds: 0.1, hold: { aim: true, fire: true } },
      { name: "upadek", seconds: 4, hold: { aim: true } },
    ],
    frames: [0.5, 0.65, 0.8, 1, 1.5, 2.2, 4.3],
    camera: { bok: { distance: 3.4, ahead: 0, turn: RIGHT, at: { x: 0.4, z: 0 }, yaw: EAST }, przod: { distance: 3.4, ahead: 0, turn: 0.9, at: { x: 0.4, z: 0 }, yaw: -EAST }, aspect: 1.45 },
  },
  /** A car of hers: in by''',1)
open(p,'w').write(s)
p='packages/engine/src/renderer/character-views.ts'
s=open(p).read()
a='    if (isFallenWeapon(view)) return this.fallen.spawn(id, view, t);\n'
assert a in s
s=s.replace(a,a+'    if (view.kind === "enemy") view = { kind: "npc", preset: "civilian", cast: "mori" } as CharacterDescriptor;\n')
open(p,'w').write(s)
