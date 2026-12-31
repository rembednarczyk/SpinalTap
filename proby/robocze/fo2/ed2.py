def sub(p,prs):
    s=open(p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a)
        s=s.replace(a,b)
    open(p,'w').write(s)
s=open('src/npr/toon-city.ts').read()
blk=s[s.index('${LAMPED_GLSL}\n  if (lamped)'):s.index('  float passage = row')]
s=s.replace(blk,'')
i=s.index('  float passage = row'); j=s.index('\n',i)+1
s=s[:j]+blk.replace('if (lamped)','if (lamped && passage < 0.5)')+s[j:]
open('src/npr/toon-city.ts','w').write(s)
sub('src/renderer/mapcity/facade2077/door-glass.ts',[
('import { wallDecoded } from "../door-slots";\n','import type { MeshSink } from "../../mesh-sink";\nimport { wallDecoded } from "../door-slots";\nimport type { FacadeFrame } from "../facade-frame";\n'),
('import type { FrontDoor } from "./family";\nimport type { Front } from "./front";\n','import { designOf, isFront } from "./assigned";\nimport type { FrontDoor } from "./family";\nimport { Front } from "./front";\nimport { Taken } from "./taken";\n'),
])
s=open('src/renderer/mapcity/facade2077/door-glass.ts').read()
s+='''
/** The same panes on a house of the table whose front of 2077 is not drawn (`?look=full` alone): its doors are the same. */
export const plainDoorGlass = (sink: MeshSink, f: FacadeFrame, lite: boolean): void => {
  const d = designOf(f);
  if (!d || !f.style.shopfront || d.doors.length === 0) return;
  const held = Taken.of(f, d, { threads: [], bridges: [] });
  f.walls.filter((w) => isFront(f, w)).forEach((w, front) => doorGlass(new Front(sink, f, w, held(w, front)), d.doors.filter((x) => x.front === front), lite));
};
'''
open('src/renderer/mapcity/facade2077/door-glass.ts','w').write(s)
sub('src/renderer/mapcity/cell-plan.ts',[
('import { designOf } from "./facade2077/assigned";\n','import { designOf } from "./facade2077/assigned";\nimport { plainDoorGlass } from "./facade2077/door-glass";\n'),
('    if (front) wornWalls(sink, from, f);\n','    if (front) wornWalls(sink, from, f);\n    else if (rooms) plainDoorGlass(sink, f, lite);\n'),
])
