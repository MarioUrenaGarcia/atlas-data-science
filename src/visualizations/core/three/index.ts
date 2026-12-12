export { Bars3D, type Bars3DProps } from './Bars3D.tsx';
export type { BarsSpec } from './builders/bars.ts';
export type { CloudPoint, CloudSpec } from './builders/cloud.ts';
export type {
  ActorKind,
  PropKind,
  StoryActor,
  StoryProp,
  StorySpec,
  Tone,
} from './builders/story.ts';
export type {
  SecondarySurface,
  SurfaceArrow,
  SurfacePoint,
  SurfaceSlice,
  SurfaceSliceSpec,
  SurfaceSpec,
  SurfaceTone,
} from './builders/surface.ts';
export type {
  LinearArrow,
  LinearCurve,
  LinearPlane,
  LinearPoint,
  LinearSpaceSpec,
  LinearTone,
} from './builders/linear.ts';
export { LinearSpace3D, type LinearSpace3DProps } from './LinearSpace3D.tsx';
export {
  applyMatrix3,
  determinant3,
  imageSemiAxes,
  interpolateMatrix,
  toMatrix3,
  type Matrix2,
  type Matrix3,
} from './linearMath.ts';
export { PointCloud3D, type PointCloud3DProps } from './PointCloud3D.tsx';
export type { CameraView, SceneBuilder, SceneContent, StageContext } from './runtime.ts';
export { WORLD, type AxisDef, type Vec3 } from './space.ts';
export { StoryStage3D, type StoryStage3DProps } from './StoryStage3D.tsx';
export { SurfacePlot3D, type SurfacePlot3DProps } from './SurfacePlot3D.tsx';
export { ThreeStage, type ThreeStageProps } from './ThreeStage.tsx';
export { DEFAULT_VIEW, STORY_VIEW, TOP_VIEW } from './views.ts';
