import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeGroup } from './axes.ts';
import { LabelSet } from './labels.ts';
import type { ScenePalette } from './palette.ts';
import type { Vec3 } from './space.ts';

export interface CameraView {
  position: Vec3;
  target: Vec3;
  /**
   * Width in world units that must stay in view; on narrow canvases the
   * camera zooms out until it fits, so nothing at the sides is cut off.
   */
  fitWidth?: number;
}

/** What a scene shows under the pointer: text lines and an optional value for clicks. */
export interface HoverInfo {
  lines: string[];
  value?: unknown;
}

export interface StageContext {
  scene: THREE.Scene;
  /** Group owned by the scene content; cleared when the stage is destroyed. */
  root: THREE.Group;
  camera: THREE.PerspectiveCamera;
  labels: LabelSet;
  reducedMotion: () => boolean;
  /** Asks for a new frame after a change made outside update or frame. */
  requestRender: () => void;
}

export interface SceneContent<P> {
  /** Applies new props or a new palette; called once right after creation. */
  update: (props: P, palette: ScenePalette) => void;
  /** Advances animations by the elapsed seconds; returns true while something still moves. */
  frame?: (seconds: number) => boolean;
  /** Describes the first object under the pointer, or null if there is nothing to say. */
  hover?: (raycaster: THREE.Raycaster) => HoverInfo | null;
  dispose?: () => void;
}

export type SceneBuilder<P> = (context: StageContext) => SceneContent<P>;

export interface StageHandle<P> {
  update: (props: P, palette: ScenePalette) => void;
  setSize: (width: number, height: number) => void;
  setActive: (active: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Turns the camera around the vertical axis by the given angle in radians. */
  rotate: (angle: number) => void;
  /** Multiplies the camera distance by factor, within the allowed range. */
  zoom: (factor: number) => void;
  resetView: () => void;
  hover: (ndcX: number, ndcY: number) => HoverInfo | null;
  dispose: () => void;
}

/** A narrow field of view keeps perspective mild, so heights at the back still compare with the front. */
const FIELD_OF_VIEW = 26;
/** World width kept in view when a camera view does not say otherwise: the chart box and its labels. */
const DEFAULT_FIT_WIDTH = 12.5;
/** Labels must end inside this fraction of the half width of the canvas. */
const FIT_MARGIN = 0.96;
const FIT_PASSES = 4;
/** The chart never shrinks below this share of its size to make room for labels. */
const MIN_FIT_ZOOM = 0.75;
const MAX_PIXEL_RATIO = 2;
const MAX_FRAME_SECONDS = 0.1;
const VIEW_TRANSITION_SECONDS = 0.6;
const MIN_DISTANCE_FACTOR = 0.35;
const MAX_DISTANCE_FACTOR = 2.4;
/** Keeps the camera above the floor so the chart is never seen from below. */
const MAX_POLAR_ANGLE = Math.PI * 0.49;

/** Soft white light from above and a gray bounce from the floor keep data colors faithful. */
const SKY = 0xffffff;
const GROUND = 0x7d8580;
const LIGHT_INTENSITY = 1.6;
/** Sun at the front right and high, so bar and surface faces toward the camera are lit. */
const SUN_POSITION: Vec3 = [4, -6, 9];
/** Distance in world units within which the pointer counts as touching a line. */
const LINE_PICK_THRESHOLD = 0.06;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Creates the WebGL renderer, the camera with orbit controls and the lights,
 * and runs the scene content. Frames are drawn on demand: only while the
 * camera eases, an animation runs or something changed, and never while the
 * canvas is off screen or the tab is hidden. Throws if WebGL is unavailable.
 */
export function createStage<P>(
  canvas: HTMLCanvasElement,
  builder: SceneBuilder<P>,
  options: {
    view: CameraView;
    reducedMotion: boolean;
    palette: ScenePalette;
    /** Called when the browser takes the WebGL context away and the scene cannot be drawn. */
    onContextLost?: () => void;
  },
): StageHandle<P> {
  // preserveDrawingBuffer keeps the last frame readable, so the PNG download
  // of the frame captures exactly what is on screen.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Planes in the linear-algebra space are clipped to the visible cube by their materials.
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
  camera.up.set(0, 0, 1);
  const home = {
    position: new THREE.Vector3(...options.view.position),
    target: new THREE.Vector3(...options.view.target),
  };
  camera.position.copy(home.position);
  camera.lookAt(home.target);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(home.target);
  controls.maxPolarAngle = MAX_POLAR_ANGLE;
  const homeDistance = home.position.distanceTo(home.target);
  controls.minDistance = homeDistance * MIN_DISTANCE_FACTOR;
  controls.maxDistance = homeDistance * MAX_DISTANCE_FACTOR;
  controls.enablePan = false;
  controls.zoomToCursor = false;
  // One finger turns the chart sideways while vertical swipes still scroll the page on phones.
  canvas.style.touchAction = 'pan-y';
  // A plain wheel scrolls the page, so a reader moving down the concept is never trapped by
  // the scene; Ctrl or Cmd with the wheel (also a trackpad pinch) reaches the controls and zooms.
  const host = canvas.parentElement ?? canvas;
  const onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
  };

  const hemisphere = new THREE.HemisphereLight(SKY, GROUND, LIGHT_INTENSITY);
  hemisphere.position.set(0, 0, 1);
  const sun = new THREE.DirectionalLight(SKY, LIGHT_INTENSITY);
  sun.position.set(...SUN_POSITION);
  scene.add(hemisphere, sun);

  let palette = options.palette;
  let reducedMotion = options.reducedMotion;
  const labels = new LabelSet(palette);
  const root = new THREE.Group();
  scene.add(root, labels.group);

  let active = true;
  let canvasHeight = 0;
  let canvasWidth = 0;
  let frameId = 0;
  let last: number | null = null;
  let transition: { from: CameraView3; to: CameraView3; t: number } | null = null;
  const raycaster = new THREE.Raycaster();
  raycaster.params.Line = { threshold: LINE_PICK_THRESHOLD };

  const requestRender = () => {
    if (frameId !== 0 || !active) return;
    frameId = requestAnimationFrame(tick);
  };

  const context: StageContext = {
    scene,
    root,
    camera,
    labels,
    reducedMotion: () => reducedMotion,
    requestRender,
  };
  const content = builder(context);
  // Listeners go on only after the content exists, so a builder that throws leaves nothing behind.
  host.addEventListener('wheel', onWheel, { capture: true });
  const onLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost?.();
  };
  const onRestored = () => requestRender();
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  let disposed = false;
  // Labels are painted before the web fonts may have loaded; repaint once they are ready.
  void document.fonts?.ready.then(() => {
    if (disposed) return;
    labels.repaint(palette);
    requestRender();
  });

  /**
   * Zooms out until every label fits across the canvas at the home view.
   * Labels grow when the camera zooms out, so a few passes settle both.
   */
  function fitLabels() {
    if (canvasHeight <= 0 || transition) return;
    camera.updateMatrixWorld();
    const floor = camera.zoom * MIN_FIT_ZOOM;
    for (let pass = 0; pass < FIT_PASSES; pass += 1) {
      labels.fitToScreen(camera, canvasHeight, canvasWidth);
      const extent = labels.horizontalExtent(camera);
      if (!extent) return;
      const reach = Math.max(Math.abs(extent.min), Math.abs(extent.max));
      if (reach <= FIT_MARGIN || camera.zoom <= floor) return;
      camera.zoom = Math.max(floor, (camera.zoom * FIT_MARGIN) / reach);
      camera.updateProjectionMatrix();
    }
  }

  function applyBackground() {
    renderer.setClearColor(palette.surface, 1);
  }

  function tick(now: number) {
    frameId = 0;
    const seconds = last === null ? 0 : Math.min(MAX_FRAME_SECONDS, (now - last) / 1000);
    last = now;
    let moving = false;
    if (transition) {
      transition.t = Math.min(1, transition.t + seconds / VIEW_TRANSITION_SECONDS);
      const k = smooth(transition.t);
      camera.position.lerpVectors(transition.from.position, transition.to.position, k);
      controls.target.lerpVectors(transition.from.target, transition.to.target, k);
      if (transition.t >= 1) transition = null;
      moving = true;
    }
    if (controls.update(seconds)) moving = true;
    if (content.frame?.(seconds)) moving = true;
    labels.fitToScreen(camera, canvasHeight, canvasWidth);
    renderer.render(scene, camera);
    if (moving) requestRender();
    else last = null;
  }

  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => {
    transition = null;
  });

  const onVisibility = () => {
    if (!document.hidden) requestRender();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const setReducedMotion = (reduced: boolean) => {
    reducedMotion = reduced;
    controls.enableDamping = !reduced;
  };
  setReducedMotion(reducedMotion);
  applyBackground();

  const moveCamera = (position: THREE.Vector3, target: THREE.Vector3) => {
    if (reducedMotion) {
      transition = null;
      camera.position.copy(position);
      controls.target.copy(target);
    } else {
      transition = {
        from: { position: camera.position.clone(), target: controls.target.clone() },
        to: { position, target },
        t: 0,
      };
    }
    requestRender();
  };

  return {
    update(props, nextPalette) {
      if (nextPalette !== palette) {
        palette = nextPalette;
        labels.repaint(palette);
        applyBackground();
      }
      content.update(props, palette);
      fitLabels();
      requestRender();
    },
    setSize(width, height) {
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Narrow screens see the whole scene by zooming out instead of cropping it.
      const visibleWidth =
        2 * homeDistance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * camera.aspect;
      camera.zoom = Math.min(1, visibleWidth / (options.view.fitWidth ?? DEFAULT_FIT_WIDTH));
      canvasHeight = height;
      canvasWidth = width;
      camera.updateProjectionMatrix();
      fitLabels();
      requestRender();
    },
    setActive(next) {
      active = next;
      if (active) requestRender();
      else if (frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
        last = null;
      }
    },
    setReducedMotion,
    rotate(angle) {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 0, 1), angle);
      moveCamera(controls.target.clone().add(offset), controls.target.clone());
    },
    zoom(factor) {
      const offset = camera.position.clone().sub(controls.target);
      const distance = Math.min(
        controls.maxDistance,
        Math.max(controls.minDistance, offset.length() * factor),
      );
      offset.setLength(distance);
      moveCamera(controls.target.clone().add(offset), controls.target.clone());
    },
    resetView() {
      moveCamera(home.position.clone(), home.target.clone());
    },
    hover(ndcX, ndcY) {
      if (!content.hover) return null;
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      return content.hover(raycaster);
    },
    dispose() {
      if (frameId !== 0) cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', onVisibility);
      host.removeEventListener('wheel', onWheel, { capture: true });
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      disposed = true;
      content.dispose?.();
      labels.clear();
      disposeGroup(root);
      controls.dispose();
      renderer.dispose();
      // Browsers cap live WebGL contexts; releasing it keeps navigation between 3D concepts safe.
      renderer.forceContextLoss();
    },
  };
}

interface CameraView3 {
  position: THREE.Vector3;
  target: THREE.Vector3;
}
