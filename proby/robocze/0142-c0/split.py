p='toon-shader.ts'; t=open(p).read()
def cut(a,b,rep,incl_b=False):
    global t
    assert t.count(a)==1,(a,t.count(a)); i=t.index(a); j=t.index(b,i)+(len(b) if incl_b else 0)
    s=t[i:j]; t=t[:i]+rep+t[j:]; return s
vert=cut('/**\n * Shared vertex stage.','/**\n * Cel shading after 1990s','')
maxl=cut('/** Number of point lights','\n\n','',True)
key=cut('  if (fill > 0.0) {\n    vec3 key =','  vec3 spec = vec3(0.0);','${LIGHT_KEY_GLSL}')
lamps=cut('  for (int i = 0; i < ${MAX_POINT_LIGHTS}; i++) {','\n${MURAL_LAMP_GLSL}','${LIGHT_LAMPS_GLSL}')
flash=cut('  if (flashLight.w > 0.0) {','  // Shadow side takes','${LIGHT_FLASH_GLSL}')
assert flash.endswith('  }\n\n')
paint=cut('  // Shadow side takes','  vec3 color = paint * lit','${LIGHT_PAINT_GLSL}')
rim=cut('  float fres = 1.0 -','${FIGURE_NEON_MAIN_GLSL}','${LIGHT_RIM_GLSL}')
t=t.replace('import { FACADE_GLSL, GROUND_GLSL, STEPS_VERTEX_GLSL } from','import { FACADE_GLSL, GROUND_GLSL } from')
t=t.replace(', FIGURE_NEON_VERTEX }',' }').replace('import { DUSK_GLSL, DUSK_KEPT_GLSL','import { DUSK_GLSL, DUSK_KEPT_GLSL')
imp='import { LIGHT_FLASH_GLSL, LIGHT_KEY_GLSL, LIGHT_LAMPS_GLSL, LIGHT_PAINT_GLSL, LIGHT_RIM_GLSL, MAX_POINT_LIGHTS } from "./toon-shader-light";\n'
a='import { SURFACE_GLSL } from "./toon-surface";\n'; assert a in t
t=t.replace(a,imp+a)
h='import { WET_REFLECTION_GLSL } from "./wet-reflection";\n\n'; assert h in t
t=t.replace(h,h+'export { MAX_POINT_LIGHTS } from "./toon-shader-light";\nexport { TOON_VERTEX } from "./toon-shader-vertex";\n\n')
open(p,'w').write(t)
open('toon-shader-vertex.ts','w').write('import { FIGURE_NEON_VERTEX } from "./figure-neon";\nimport { STEPS_VERTEX_GLSL } from "./toon-city";\n\n'+vert.rstrip()+'\n')
def c(doc,name,s): return f'/** {doc} */\nexport const {name} = /* glsl */ `{s}`;\n'
open('toon-shader-light.ts','w').write('''/*
 * How the toon shader lights a surface and paints its shade, parts of `main` in `TOON_FRAGMENT` in the order they run (ADR-0142 C0):
 * what the shading of the characters changes stands here, the city's own light in `dusk-look.ts` and `neon-*.ts`.
 */

'''+maxl.rstrip()+'\n\n'+'\n'.join([
c('The key of what has a `fill` (the characters), from the camera\'s side: added to `lit`, and to `moon`, the share of the lit paint.','LIGHT_KEY_GLSL',key),
c('The street\'s lamps: each a band of `lit`, and its highlight on what is glossy in `spec`.','LIGHT_LAMPS_GLSL',lamps),
c('The flash of a shot.','LIGHT_FLASH_GLSL',flash),
c('The paint, lit or in the shade.','LIGHT_PAINT_GLSL',paint),
c('The light on the edges turned from the eye.','LIGHT_RIM_GLSL',rim)]))
