import sys
for w,base in (("miara5",0),("miara5-dzis",1)):
    p=f"{w}/packages/engine/src/npr/toon-shader.ts"; s=open(p).read()
    if "9e1" not in s:
        i=s.index("gl_FragColor = vec4(color, 1.0);"); j=s.index("#endif",i)+6
        s=s[:j]+"\n  if (rimStrength > 9e1) gl_FragColor = vec4(rimStrength < 150.0 ? vec3(1.0, 0.0, 0.0) : rimStrength < 250.0 ? vec3(0.0, 1.0, 0.0) : rimStrength < 350.0 ? vec3(0.0, 0.0, 1.0) : vec3(0.0), gl_FragColor.a);"+s[j:]
        open(p,"w").write(s)
    p=f"{w}/tools/character-preview/src/page/main.ts"; s=open(p).read()
    if "miaraIds" not in s:
        s=s.replace('const FLOOR = 900;','import { miaraIds } from "./miara.ts";\nconst FLOOR = 900;')
        a='''      stage.scene.render();
      out.push(canvas.toDataURL("image/jpeg", 0.92));'''
        assert a in s
        s=s.replace(a,'''      const seeded = random;
      stage.scene.render();
      out.push(canvas.toDataURL("image/jpeg", 0.92));
      const after = random;
      if ((shot as { ids?: boolean }).ids) out.push(...miaraIds(stage.scene, canvas, () => { random = seeded; stage.scene.render(); }));
      random = after;''')
        b='''      const stance = doingAt(shot, i / 30);'''
        assert b in s
        s=s.replace(b,b+'''
      const act = (shot as { act?: { at: number; effect: string } }).act;
      if (act && i === Math.round(act.at * 30)) {
        if (act.effect === "die") renderer.despawn(ids.get(who)!, "killed");
        else renderer.playEffect({ ...JSON.parse(act.effect), entityId: ids.get(who)! });
      }''')
        open(p,"w").write(s)
