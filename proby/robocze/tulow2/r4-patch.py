import sys
for w in ("miara-po","miara-dzis"):
    p=f"{w}/packages/engine/src/npr/toon-shader.ts"; s=open(p).read()
    if "9e1" not in s:
        i=s.index("gl_FragColor = vec4(color, 1.0);"); j=s.index("#endif",i)+6
        s=s[:j]+"\n  if (rimStrength > 9e1) gl_FragColor = vec4(rimStrength < 150.0 ? vec3(1.0, 0.0, 0.0) : rimStrength < 250.0 ? vec3(0.0, 1.0, 0.0) : rimStrength < 350.0 ? vec3(0.0, 0.0, 1.0) : vec3(0.0), gl_FragColor.a);"+s[j:]
        open(p,"w").write(s)
    p=f"{w}/tools/character-preview/src/page/main.ts"; s=open(p).read()
    if "miaraIds" not in s:
        s=s.replace('const FLOOR = 900;','import { miaraIds } from "./miara.ts";\nconst FLOOR = 900;')
        s=s.replace('''      stage.scene.render();
      out.push(canvas.toDataURL("image/jpeg", 0.92));''','''      const seeded = random;
      stage.scene.render();
      out.push(canvas.toDataURL("image/jpeg", 0.92));
      const after = random;
      if ((shot as { ids?: boolean }).ids) out.push(...miaraIds(stage.scene, canvas, () => { random = seeded; stage.scene.render(); }));
      random = after;''')
        open(p,"w").write(s)
