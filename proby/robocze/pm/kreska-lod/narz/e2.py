p='packages/engine/src/npr/line-art.ts'; s=open(p).read()
a='''const PLAIN_READS_GLSL = /* glsl */ `
float depthAt(vec2 uv) { return texture2D(depthSampler, uv).r; }
vec3 normalAt(vec2 uv) { return decodeNormal(texture2D(normalSampler, uv)); }
`;
'''
assert a in s; s=s.replace(a,'')
s=s.replace('''#else
${PLAIN_READS_GLSL}
#endif
''','''#else
float depthAt(vec2 uv) { return texture2D(depthSampler, uv).r; }
vec3 normalAt(vec2 uv) { return decodeNormal(texture2D(normalSampler, uv)); }
#endif
''')
s=s.replace('BUFFER_READS_GLSL = /* glsl */ `\n${NORMAL_DECODE_GLSL}\n','BUFFER_READS_GLSL = /* glsl */ `${NORMAL_DECODE_GLSL}')
open(p,'w').write(s)
p='packages/engine/src/npr/ink-reach-pass.ts'; s=open(p).read()
s=s.replace('import { type Camera, Constants,','import { type Camera, Color4, Constants,')
a='''blockCompilation: true });
'''
assert s.count(a)==1
s=s.replace(a,a+'''    // What it holds before the programs are there: nothing told, not the scene's own colour.
    this.tiles.clearColor = new Color4(0, 0, 0, 0);
''')
open(p,'w').write(s)
