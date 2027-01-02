p="packages/engine/src/npr/outline.ts"
s=open(p).read()
s=s.replace('import { Color3, Material, Vector3, type AbstractMesh, type Mesh, type Node, type Scene }','import { Color3, Material, TransformNode, Vector3, type AbstractMesh, type Mesh, type Scene }')
a=s.index("/** The figure a mesh is of,"); b=s.index("/**\n * Babylon draws the hull with")
s=s[:a]+'''/** Where the figure stands that a mesh is of, with what it wears and holds: measured from there, every line on it goes out at once. */
const standsAt = (mesh: AbstractMesh): Vector3 => {
  let top: TransformNode = mesh;
  while (top.parent instanceof TransformNode) top = top.parent;
  return top.absolutePosition;
};

/** `lineShare` of the figure a mesh is of, in the picture drawn now. */
const shareOf = (mesh: AbstractMesh, scene: Scene): number => {
  const camera = scene.activeCamera;
  if (!camera || !fades(mesh)) return 1;
  // A lens without perspective draws everything as one metre off.
  const d = camera.mode === Camera.ORTHOGRAPHIC_CAMERA ? 1 : Math.max(camera.minZ, Vector3.Distance(camera.globalPosition, standsAt(mesh)));
  return lineShare(d, camera.getProjectionMatrix().m[5]!, scene.getEngine().getRenderHeight());
};

'''+s[b:]
s=s.replace("TransformNode, Vector3, type AbstractMesh","CameraClass as Camera, TransformNode, Vector3, type AbstractMesh") if False else s
s=s.replace("import { Color3, Material,","import { CameraClass as Camera, Color3, Material,")
s=s.replace('''round the figure and never before it.
 */''','''round the figure and never before it.
 * A line gone with the distance is left out here, not by `renderOutline`: the scanner and the fade near the camera keep that one, and the loading screen compiles the lines by it.
 */''')
s=s.replace('''width !== SHEET_GLASS_WIDTH)) return whole(subMesh, batch, useOverlay, pass);
''','''width !== SHEET_GLASS_WIDTH)) return whole(subMesh, batch, useOverlay, pass);
    const share = shareOf(mesh, scene);
    if (share === 0) return;
''')
s=s.replace('''    if (width === SHEET_GLASS_WIDTH) mesh.outlineWidth = glassWidth(d, camera ? camera.getProjectionMatrix().m[5]! : 1);
''','''    mesh.outlineWidth = share * (width === SHEET_GLASS_WIDTH ? glassWidth(d, camera ? camera.getProjectionMatrix().m[5]! : 1) : width);
''')
open(p,"w").write(s)
