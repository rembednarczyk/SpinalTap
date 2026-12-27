import subprocess,os
W='/tmp/claude-0/s/999399459739/scratchpad/v2-tusz/wt/'; N=W+'packages/engine/src/npr/'
M=[
('rozmycie bez wyjścia na niebie','contact-shade.ts','  float d = depthTexel(vUV);\n  if (d <= 0.0) { gl_FragColor = vec4(0.0); return; }\n  mat4','  float d = depthTexel(vUV);\n  mat4'),
('skrót rozmycia zwraca pełny cień','contact-shade.ts','vec4(1.0)) <= 0.0) { gl_FragColor = vec4(0.0); return; }','vec4(1.0)) <= 0.0) { gl_FragColor = vec4(1.0); return; }'),
('waga rozmycia na 2x szerszej głębokości','contact-shade.ts','(0.03 * d + 1e-3)','(0.06 * d + 1e-3)'),
('środek rozmycia czytany zwykle','contact-shade.ts','float d = depthTexel(vUV);\n  if (d <= 0.0) { gl_FragColor = vec4(0.0); return; }\n  mat4','float d = texture2D(depthSampler, vUV).r;\n  if (d <= 0.0) { gl_FragColor = vec4(0.0); return; }\n  mat4'),
('skrót stopnia zwraca próg','line-art.ts','- ${SHADE_STEP}) return 0.0;','- ${SHADE_STEP}) return shadeParams.z;'),
('górny koniec stopnia x3','line-art.ts','shadeParams.z + ${SHADE_STEP}, occ','shadeParams.z + 0.09, occ'),
('głębokość przed WebGL2 zawsze 0','gbuffer-formats.ts','#else\nfloat depthTexel(vec2 uv) { return texture2D(depthSampler, uv).r; }','#else\nfloat depthTexel(vec2 uv) { return 0.0; }'),
('waga stopnia: inna szerokość','line-art.ts','abs(depthTexel(vUV + o) - d) / (0.02 * d','abs(depthTexel(vUV + o) - d) / (0.04 * d'),
('rozmycie na pełnym wejściu','contact-shade-pass.ts','size: 0.5, camera','size: 1, camera'),
]
def run():
    p=subprocess.run('timeout 200 pnpm exec vitest run packages/engine/test/ink-reads.test.ts 2>&1 | grep -E "Tests |FAIL|Error:" | head -4',shell=True,cwd=W,capture_output=True,text=True); return p.stdout.strip().replace('\n',' | ')[:260]
print('czysto:',run(),flush=True)
for n,f,a,b in M:
    t=open(N+f).read(); assert t.count(a)==1,(n,t.count(a))
    open(N+f,'w').write(t.replace(a,b))
    try: print(n,'=>',run(),flush=True)
    finally: open(N+f,'w').write(t)
