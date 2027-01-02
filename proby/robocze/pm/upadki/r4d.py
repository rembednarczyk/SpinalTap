p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
r('moveAnkle(rig, side, Vector3.Lerp(ankles[side], new Vector3(to[side].x, now.y, to[side].z), k).subtractInPlace(now), 1 - k);','moveAnkle(rig, side, Vector3.Lerp(ankles[side], now, k).subtractInPlace(now), 1 - k);')
r('''    const about = Quaternion.FromUnitVectorsToRef(out.scale(1 / r), to, new Quaternion());
''','''    const by = Math.atan2(Vector3.Dot(Vector3.Cross(out, to), along), Vector3.Dot(out, to));
    const about = Quaternion.RotationAxis(along, by);
''')
open(p,'w').write(s)
