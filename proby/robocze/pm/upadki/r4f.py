p='tools/animations/src/porownaj/film/film.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r(''' * The falls' (`--upadki`) is two columns: both are the game as it stands, so "dzis" is taken with the engine's files of main in place.''',''' * The falls' (`--upadki`) is three columns, today's, the last round's and the new: each is the game as it stands, so "dzis" and "runda" are taken with the engine's files of main and of that round in place.''')
r('''const COLUMNS = ([["oryginal", "oryginał"], ["dzis", "dziś"], ["nowe", "nowe"]] as const).slice(two ? 1 : 0);''','''const COLUMNS: readonly (readonly [string, string])[] = values.upadki ? [["dzis", "dziś"], ["runda", "runda 3"], ["nowe", "runda 4"]] : ([["oryginal", "oryginał"], ["dzis", "dziś"], ["nowe", "nowe"]] as const).slice(two ? 1 : 0);''')
r('hstack=inputs=${N},pad=1280:720','hstack=inputs=${N},scale=1280:-2,pad=1280:720')
open(p,'w').write(s)
p='tools/animations/src/porownaj/film/page/main.ts';s=open(p).read()
r('''    const rig = rigOf(id);
    if (!take.fists)''','''    const rig = rigOf(id);
    // A cross on the ground where the figure stands as it dies: how far it goes shows against it.
    if (params.has("siatka")) {
      const from = { x: 0, y: 0.004, z: -shot.from * (take.doing(-1).speed ?? 0) };
      for (const [n, size] of [[0, { x: 0.3, y: 0.01, z: 0.05 }], [1, { x: 0.05, y: 0.01, z: 0.3 }]] as const) {
        if (id > 1) renderer.despawn(990 + n, "unloaded");
        renderer.spawn(990 + n, { kind: "block", size, material: "glass" }, { position: from, yaw: 0, pitch: 0, speed: 0 });
      }
    }
    if (!take.fists)''')
open(p,'w').write(s)
