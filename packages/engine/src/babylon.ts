/**
 * The only module that imports Babylon.js. Deep imports keep the bundle tree-shakeable;
 * the side-effect imports at the bottom register the scene components the engine uses.
 */
export { Engine } from "@babylonjs/core/Engines/engine";
export { EngineStore } from "@babylonjs/core/Engines/engineStore";
export { Scene } from "@babylonjs/core/scene";
export { Viewport } from "@babylonjs/core/Maths/math.viewport";
export { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
export type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
export { Matrix, Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
export type { Plane } from "@babylonjs/core/Maths/math.plane";
export { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
export { Effect } from "@babylonjs/core/Materials/effect";
export { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
export { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
export { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
export { ColorCurves } from "@babylonjs/core/Materials/colorCurves";
export { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
export { CreateLathe } from "@babylonjs/core/Meshes/Builders/latheBuilder";
export type { Mesh } from "@babylonjs/core/Meshes/mesh";
export type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
export type { MorphTarget } from "@babylonjs/core/Morph/morphTarget";
export { TransformNode } from "@babylonjs/core/Meshes/transformNode";
export { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
export type { Camera } from "@babylonjs/core/Cameras/camera";
export { Ray } from "@babylonjs/core/Culling/ray";
export { BoundingInfo } from "@babylonjs/core/Culling/boundingInfo";
export { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
export { ParticleSystem } from "@babylonjs/core/Particles/particleSystem";
export { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation";
export { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
export { Texture } from "@babylonjs/core/Materials/Textures/texture";
export { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
export { RawTexture3D } from "@babylonjs/core/Materials/Textures/rawTexture3D";
export { ProceduralTexture } from "@babylonjs/core/Materials/Textures/Procedurals/proceduralTexture";
export type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
export { Constants } from "@babylonjs/core/Engines/constants";
export { Camera as CameraClass } from "@babylonjs/core/Cameras/camera";
export { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
export { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
export { geometryVertexShader } from "@babylonjs/core/Shaders/geometry.vertex";
export { geometryPixelShader } from "@babylonjs/core/Shaders/geometry.fragment";
export { glowMapGenerationPixelShader } from "@babylonjs/core/Shaders/glowMapGeneration.fragment";
export { outlinePixelShader } from "@babylonjs/core/Shaders/outline.fragment";
export { GeometryBufferRenderer, Uniforms as GeometryBufferUniforms } from "@babylonjs/core/Rendering/geometryBufferRenderer";
export { Mesh as MeshClass } from "@babylonjs/core/Meshes/mesh";
export { Geometry as GeometryClass } from "@babylonjs/core/Meshes/geometry";
export { MultiMaterial } from "@babylonjs/core/Materials/multiMaterial";
export { Material } from "@babylonjs/core/Materials/material";
export { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
export { SubMesh } from "@babylonjs/core/Meshes/subMesh";
export { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
export { Buffer, VertexBuffer } from "@babylonjs/core/Buffers/buffer";
export { Bone } from "@babylonjs/core/Bones/bone";
export { Skeleton } from "@babylonjs/core/Bones/skeleton";
export { BindBonesParameters } from "@babylonjs/core/Materials/materialHelper.functions";
export { Quaternion } from "@babylonjs/core/Maths/math.vector";
export { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
export type { AssetContainer } from "@babylonjs/core/assetContainer";
export type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";

import type { registerGLTFExtension } from "@babylonjs/loaders/glTF/2.0";

/** glTF 2.0 support is loaded on demand so the base bundle stays small. */
export const loadGltfPlugin = async (): Promise<void> => {
  const { registerGLTFExtension } = await import("@babylonjs/loaders/glTF/2.0");
  keepFileAddress(registerGLTFExtension);
};

/** Name of the loader's part that keeps a file's own address (`BYTES_ADDRESS`). */
const FILE_ADDRESS = "SEKI_file_address";
/** How the address of a file given as bytes starts (`loadUnboxed`), its number after it. */
export const BYTES_ADDRESS = "bytes-";

let addressKept = false;

/**
 * Babylon names a file given as bytes by a chance of its own, so the texture cache never knew one read twice. With no such
 * name the file's address alone tells its textures: Seki's of the game and of the menu are one set in the card (G-2041).
 */
const keepFileAddress = (register: typeof registerGLTFExtension): void => {
  if (addressKept) return;
  addressKept = true;
  register(FILE_ADDRESS, false, (loader) => {
    const file = loader as unknown as { _rootUrl: string; _fileName: string };
    if (file._rootUrl.startsWith(BYTES_ADDRESS)) file._fileName = "";
    return { name: FILE_ADDRESS, enabled: false, dispose: () => undefined };
  });
};

/** The KTX2 container, whose decoder's addresses the trial of compressed textures sets (ADR-0076); without it nobody loads this. */
export const loadKtx2Container = async () => (await import("@babylonjs/core/Misc/khronosTextureContainer2")).KhronosTextureContainer2;

import "@babylonjs/core/Rendering/outlineRenderer";
import "@babylonjs/core/Rendering/geometryBufferRendererSceneComponent";
import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex";
import "@babylonjs/core/Shaders/ShadersInclude/bonesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/bonesVertex";
import "@babylonjs/core/Shaders/ShadersInclude/morphTargetsVertexGlobalDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/morphTargetsVertexDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/morphTargetsVertexGlobal";
import "@babylonjs/core/Shaders/ShadersInclude/morphTargetsVertex";
import "@babylonjs/core/Particles/particleSystemComponent";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Layers/effectLayerSceneComponent";
import "@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent";
export { ReflectionProbe } from "@babylonjs/core/Probes/reflectionProbe";
