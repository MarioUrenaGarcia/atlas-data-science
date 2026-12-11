import type { CameraView } from './runtime.ts';

/**
 * Camera presets in world units. The default looks from the front right and
 * slightly above, so x reads left to right, y recedes and z points up.
 */
export const DEFAULT_VIEW: CameraView = { position: [9.2, -12.4, 8.6], target: [0, 0, 0.8] };

/** Low, frontal camera for story scenes where objects stand on the floor. */
export const STORY_VIEW: CameraView = {
  position: [0, -15.5, 7],
  target: [0, 0, 0.8],
  fitWidth: 15,
};

/** Camera straight above, for reading a surface as a contour map. */
export const TOP_VIEW: CameraView = { position: [0, -0.01, 18], target: [0, 0, 0] };
