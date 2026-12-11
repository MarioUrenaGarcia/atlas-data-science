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
}

/** Pixels per text line in the texture; high enough to stay crisp when zoomed. */
const TEXTURE_FONT_PX = 64;
const PADDING_PX = 14;
const FONT_FAMILY = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";
const DEFAULT_SIZE = 0.28;
/**
 * Smallest font size on screen, in CSS pixels, however far the camera goes.
 * Digits are about 0.7 of the font size, so 15 px keeps them near 11 px tall.
 */
const MIN_SCREEN_PX = 15;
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
  options: Required<Omit<LabelOptions, 'color'>> & { color: PaletteColor };
  texture: THREE.CanvasTexture | null;
  /** Sprite scale at the nominal text size, before any enlargement for legibility. */
  base: { x: number; y: number };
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
      options: {
        color: options.color ?? ((palette) => palette.text),
        size: options.size ?? DEFAULT_SIZE,
        weight: options.weight ?? 400,
        anchor: options.anchor ?? 'center',
        plate: options.plate ?? false,
      },
    };
    if (entry.options.anchor === 'left') sprite.center.set(0, 0.5);
    else if (entry.options.anchor === 'right') sprite.center.set(1, 0.5);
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
      setPosition: (next) => sprite.position.set(next[0], next[1], next[2]),
      setVisible: (visible) => {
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
  fitToScreen(camera: THREE.PerspectiveCamera, viewportHeight: number): void {
    if (viewportHeight <= 0) return;
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const position = new THREE.Vector3();
    for (const entry of this.entries) {
      entry.sprite.getWorldPosition(position);
      const distance = Math.max(0.01, position.distanceTo(camera.position));
      const pixelsPerUnit = (viewportHeight * camera.zoom) / (2 * distance * halfTan);
      const factor = Math.max(1, MIN_SCREEN_PX / (entry.options.size * pixelsPerUnit));
      entry.sprite.scale.set(entry.base.x * factor, entry.base.y * factor, 1);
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
