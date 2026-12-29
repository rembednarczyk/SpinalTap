p='packages/engine/src/npr/line-art.ts'; s=open(p).read()
i=s.index('const BUFFER_READS_GLSL'); j=s.index('/**\n * With `SHADED` defined, the input')
s=s[:i]+'''const bufferReads = (read: (sampler: string) => string): string => /* glsl */ `
float depthAt(vec2 uv) { return ${read("depthSampler")}.r; }
${NORMAL_DECODE_GLSL}
vec3 normalAt(vec2 uv) { return decodeNormal(${read("normalSampler")}); }
`;

'''+s[j:]
a='${BUFFER_READS_GLSL}\n'; assert s.count(a)==1
s=s.replace(a,'''#if defined(PAINTED_INK) && defined(WEBGL2)
${bufferReads((sampler) => `textureLod(${sampler}, uv, 0.0)`)}
#else
${bufferReads((sampler) => `texture2D(${sampler}, uv)`)}
#endif
''')
open(p,'w').write(s)
