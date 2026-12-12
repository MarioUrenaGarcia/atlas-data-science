import * as THREE from 'three';
import type { ScenePalette } from './palette.ts';
import type { Vec3 } from './space.ts';

/** Picks a color from the palette, so labels follow the theme. */
export type PaletteColor = (palette: ScenePalette) => string;

export interface LabelOptions {
  color?: PaletteColor;
  /** Height of the text in world units. */
  size?: number;
  weight?: 400 | 600 | 700;
  /** Which side of the text sits on the anchor point. */
  anchor?: 'center' | 'left' | 'right';
  /** Draws a rounded plate behind the text, for values over busy areas. */
  plate?: boolean;
  /**
   * Direction, in units of the text height, in which the label moves away from
   * its anchor when it is enlarged for legibility, so a bigger axis name does
   * not run into the tick numbers next to it.
   */
  push?: Vec3;
  /**
   * Tick numbers and category names: hidden while they overlap a label kept
   * before them, so a narrow screen shows every second or third one instead
   * of a pile of overlapping text.
   */
  cull?: boolean;
  /** Second place for the label, used when the first one would leave the canvas. */
  fallback?: { at: Vec3; anchor?: 'center' | 'left' | 'right' };
}

/** Pixels per text line in the texture; high enough to stay crisp when zoomed. */
const TEXTURE_FONT_PX = 64;
const PADDING_PX = 14;
const FONT_FAMILY = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";
const DEFAULT_SIZE = 0.28;
/**
 * Smallest font size on screen, in CSS pixels, however far the camera goes.
 * Labels that would then collide are thinned out (see cull), not shrunk.
 */
const MIN_SCREEN_PX = 12;
/** Share of the sprite height taken by the glyphs; the rest is padding around them. */
const TEXT_HEIGHT_SHARE = 0.7;
/** Free space required between two tick labels, in CSS pixels. */
const CULL_GAP_PX = 4;
/** Keeps labels sharp when the camera looks at them at a grazing angle. */
const TEXTURE_ANISOTROPY = 4;

export interface Label {
  readonly sprite: THREE.Sprite;
  setText: (text: string) => void;
  setPosition: (position: Vec3) => void;
  setVisible: (visible: boolean) => void;
}

interface Entry {
  sprite: THREE.Sprite;
  text: string;
  options: Required<Omit<LabelOptions, 'color' | 'push' | 'cull' | 'fallback'>> & {
    color: PaletteColor;
  };
  fallback: LabelOptions['fallback'] | null;
  cull: boolean;
  /** Set by the user of the label; culling never shows a label hidden on purpose. */
  wanted: boolean;
  /** Position given by the caller; the drawn position adds the push. */
  anchorAt: THREE.Vector3;
  push: Vec3 | null;
  /** Enlargement applied by the last fit to the screen. */
  factor: number;
  texture: THREE.CanvasTexture | null;
  /** Sprite scale at the nominal text size, before any enlargement for legibility. */
  base: { x: number; y: number };
}

function setAnchor(sprite: THREE.Sprite, anchor: 'center' | 'left' | 'right'): void {
  sprite.center.set(anchor === 'left' ? 0 : anchor === 'right' ? 1 : 0.5, 0.5);
}

/**
 * Text drawn into a canvas texture and shown on a sprite that always faces
 * the camera. Depth testing is off so axis names and values are never hidden
 * behind the surface they describe. Every label is repainted when the theme
 * changes.
 */
export class LabelSet {
  readonly group = new THREE.Group();
  private entries = new Set<Entry>();
  private palette: ScenePalette;

  constructor(palette: ScenePalette) {
    this.palette = palette;
    this.group.name = 'labels';
  }

  add(text: string, position: Vec3, options: LabelOptions = {}): Label {
    const material = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(material);
    sprite.renderOrder = 10;
    sprite.position.set(position[0], position[1], position[2]);
    const entry: Entry = {
      sprite,
      text,
      texture: null,
      base: { x: 1, y: 1 },
      anchorAt: new THREE.Vector3(position[0], position[1], position[2]),
      push: options.push ?? null,
      cull: options.cull ?? false,
      fallback: options.fallback ?? null,
      wanted: true,
      factor: 1,
      options: {
        color: options.color ?? ((palette) => palette.text),
        size: options.size ?? DEFAULT_SIZE,
        weight: options.weight ?? 400,
        anchor: options.anchor ?? 'center',
        plate: options.plate ?? false,
      },
    };
    setAnchor(sprite, entry.options.anchor);
    this.entries.add(entry);
    this.group.add(sprite);
    this.paint(entry);
    return {
      sprite,
      setText: (next) => {
        if (next === entry.text) return;
        entry.text = next;
        this.paint(entry);
      },
      setPosition: (next) => {
        entry.anchorAt.set(next[0], next[1], next[2]);
        this.place(entry);
      },
      setVisible: (visible) => {
        entry.wanted = visible;
        sprite.visible = visible;
      },
    };
  }

  remove(label: Label): void {
    for (const entry of this.entries) {
      if (entry.sprite !== label.sprite) continue;
      this.release(entry);
      this.entries.delete(entry);
      return;
    }
  }

  clear(): void {
    for (const entry of this.entries) this.release(entry);
    this.entries.clear();
  }

  repaint(palette: ScenePalette): void {
    this.palette = palette;
    for (const entry of this.entries) this.paint(entry);
  }

  /**
   * Enlarges labels that would be drawn smaller than MIN_SCREEN_PX, so tick
   * numbers stay readable on phones and when the camera moves away. Labels
   * never shrink below their nominal size.
   */
  fitToScreen(
    camera: THREE.PerspectiveCamera,
    viewportHeight: number,
    viewportWidth = viewportHeight,
  ): void {
    if (viewportHeight <= 0) return;
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const position = new THREE.Vector3();
    for (const entry of this.entries) {
      entry.sprite.getWorldPosition(position);
      const distance = Math.max(0.01, position.distanceTo(camera.position));
      const pixelsPerUnit = (viewportHeight * camera.zoom) / (2 * distance * halfTan);
      const factor = Math.max(1, MIN_SCREEN_PX / (entry.options.size * pixelsPerUnit));
      entry.sprite.scale.set(entry.base.x * factor, entry.base.y * factor, 1);
      entry.factor = factor;
      this.place(entry);
    }
    this.cullOverlaps(camera, viewportWidth, viewportHeight);
  }

  /** Screen rectangle of a label in CSS pixels, from its projected anchor and drawn size. */
  private screenRect(
    entry: Entry,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
  ): { left: number; right: number; top: number; bottom: number } {
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const position = entry.sprite.position.clone();
    const distance = Math.max(0.01, position.distanceTo(camera.position));
    const pixelsPerUnit = (height * camera.zoom) / (2 * distance * halfTan);
    position.project(camera);
    const cx = ((position.x + 1) / 2) * width;
    const cy = ((1 - position.y) / 2) * height;
    const w = entry.sprite.scale.x * pixelsPerUnit;
    const h = entry.sprite.scale.y * pixelsPerUnit * TEXT_HEIGHT_SHARE;
    const left = cx - entry.sprite.center.x * w;
    const top = cy - (1 - entry.sprite.center.y) * h;
    return { left, right: left + w, top, bottom: top + h };
  }

  private cullOverlaps(camera: THREE.PerspectiveCamera, width: number, height: number): void {
    const kept: { left: number; right: number; top: number; bottom: number }[] = [];
    // Labels that always show (axis names, values) are placed first; ticks fit around them.
    const ordered = [...this.entries].sort((a, b) => Number(a.cull) - Number(b.cull));
    for (const entry of ordered) {
      if (!entry.wanted) continue;
      let rect = this.screenRect(entry, camera, width, height);
      if (entry.fallback && (rect.left < 0 || rect.right > width)) {
        const { at, anchor = 'center' } = entry.fallback;
        entry.sprite.position.set(at[0], at[1], at[2]);
        setAnchor(entry.sprite, anchor);
        rect = this.screenRect(entry, camera, width, height);
      } else if (entry.fallback) {
        setAnchor(entry.sprite, entry.options.anchor);
      }
      const collides = kept.some(
        (other) =>
          rect.left < other.right + CULL_GAP_PX &&
          other.left < rect.right + CULL_GAP_PX &&
          rect.top < other.bottom &&
          other.top < rect.bottom,
      );
      entry.sprite.visible = !(entry.cull && collides);
      if (entry.sprite.visible) kept.push(rect);
    }
  }

  /**
   * Horizontal extent of every visible label in normalized device coordinates,
   * so the stage can zoom out until all of them fit in the canvas.
   */
  horizontalExtent(camera: THREE.PerspectiveCamera): { min: number; max: number } | null {
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const point = new THREE.Vector3();
    let min = Infinity;
    let max = -Infinity;
    for (const entry of this.entries) {
      if (!entry.sprite.visible) continue;
      const width = entry.sprite.scale.x;
      for (const side of [-entry.sprite.center.x, 1 - entry.sprite.center.x]) {
        point
          .copy(entry.sprite.position)
          .addScaledVector(right, side * width)
          .project(camera);
        min = Math.min(min, point.x);
        max = Math.max(max, point.x);
      }
    }
    return Number.isFinite(min) ? { min, max } : null;
  }

  private place(entry: Entry): void {
    const { sprite, anchorAt, push, factor } = entry;
    sprite.position.copy(anchorAt);
    if (push) {
      const shift = (factor - 1) * entry.options.size;
      sprite.position.x += push[0] * shift;
      sprite.position.y += push[1] * shift;
      sprite.position.z += push[2] * shift;
    }
  }

  private release(entry: Entry): void {
    this.group.remove(entry.sprite);
    entry.texture?.dispose();
    entry.sprite.material.dispose();
  }

  private paint(entry: Entry): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    const font = `${entry.options.weight} ${TEXTURE_FONT_PX}px ${FONT_FAMILY}`;
    context.font = font;
    const width = Math.ceil(context.measureText(entry.text).width) + 2 * PADDING_PX;
    const height = Math.ceil(TEXTURE_FONT_PX * 1.35) + PADDING_PX;
    canvas.width = Math.max(4, width);
    canvas.height = height;
    context.font = font;
    context.textBaseline = 'middle';
    if (entry.options.plate) {
      context.fillStyle = this.palette.surface;
      context.globalAlpha = 0.88;
      context.beginPath();
      context.roundRect(0, 0, canvas.width, canvas.height, height / 3);
      context.fill();
      context.globalAlpha = 1;
    }
    context.fillStyle = entry.options.color(this.palette);
    context.fillText(entry.text, PADDING_PX, height / 2);
    entry.texture?.dispose();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = TEXTURE_ANISOTROPY;
    entry.texture = texture;
    entry.sprite.material.map = texture;
    entry.sprite.material.needsUpdate = true;
    const worldHeight = entry.options.size * (height / TEXTURE_FONT_PX);
    entry.base = { x: (worldHeight * canvas.width) / canvas.height, y: worldHeight };
    entry.sprite.scale.set(entry.base.x, entry.base.y, 1);
  }
}
