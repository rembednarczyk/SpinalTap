p='packages/sim/src/content/traffic-net.ts'
s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
rep(''' * watched (G-1614). Short, so not under `MIN_TROLLEY`: their lanes only carry the lines on (`lineAlong`).
 */
const TROLLEY_RINGS: ReadonlySet<string> = new Set(["Rondo Porucznika Henryka Cybulskiego"]);
''',''' * watched (G-1614). Short, so not under `MIN_TROLLEY`: their lanes only carry the lines on (`lineAlong`). Each from the
 * street whose line comes in to the one it goes out along, by OSM's wires (`trolley_wire=yes`): at Rondo Dmowskiego from
 * Aleja Unii Lubelskiej (w230519119) round the eastern side (w330086795) into Lwowska (w60610291), the map's edge 47 m on
 * (G-1638). Its western side's wires (w184191188) come from Lwowska southbound, which has no line in the game.
 */
const TROLLEY_RINGS: ReadonlyMap<string, { readonly from: string; readonly to: string }> = new Map([
  ["Rondo Porucznika Henryka Cybulskiego", { from: "Mełgiewska", to: "Mełgiewska" }],
  ["Rondo Romana Dmowskiego", { from: "Aleja Unii Lubelskiej", to: "Lwowska" }],
]);
''')
open(p,'w').write(s)
