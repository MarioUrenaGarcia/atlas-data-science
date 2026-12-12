import * as THREE from 'three';
import { disposeGroup } from '../axes.ts';
import type { Label } from '../labels.ts';
import { paletteSeries, type ScenePalette } from '../palette.ts';
import type { HoverInfo, SceneBuilder } from '../runtime.ts';
import type { Vec3 } from '../space.ts';

export type ActorKind = 'person' | 'box' | 'ball' | 'coin' | 'bus' | 'marker';

/** Color of an actor: a data series index, the highlight color or the neutral gray. */
export type Tone = number | 'highlight' | 'neutral';

export interface StoryActor {
  /** Stable identity: an actor with the same id walks to its new place instead of reappearing. */
  id: string;
  kind: ActorKind;
  /** Target position in world units, on the floor (z = 0). */
  at: Vec3;
  /** Where a new actor appears before moving to at, such as the door. */
  from?: Vec3;
  tone?: Tone;
  /** Short text above the actor, such as its arrival time. */
  label?: string;
  scale?: number;
  /** Text shown under the pointer. */
  description?: string;
}

export type PropKind = 'counter' | 'door' | 'lane' | 'shelf' | 'post';

export interface StoryProp {
  kind: PropKind;
  at: Vec3;
  /** Width, depth and height in world units. */
  size?: Vec3;
  label?: string;
}

export interface StorySpec {
  actors: readonly StoryActor[];
  scenery?: readonly StoryProp[];
  /** Floor width and depth in world units. */
  floor?: readonly [number, number];
}

const DEFAULT_FLOOR: readonly [number, number] = [14, 6];
/** Fraction of the remaining distance covered per second; fast at first, gentle on arrival. */
const WALK_RATE = 4.5;
const SETTLED = 0.004;
const BOB_HEIGHT = 0.05;
const BOB_FREQUENCY = 11;
/** Text sizes and lift of the labels, in world units. */
const PROP_LABEL_SIZE = 0.26;
const PROP_LABEL_LIFT = 0.55;
const ACTOR_LABEL_SIZE = 0.24;
const LABEL_HEIGHT: Record<ActorKind, number> = {
  person: 1.85,
  box: 0.95,
  ball: 0.75,
  coin: 0.55,
  bus: 1.75,
  marker: 0.6,
};

interface ActorState {
  spec: StoryActor;
  group: THREE.Group;
  label: Label | null;
  target: THREE.Vector3;
  phase: number;
}

function toneColor(palette: ScenePalette, tone: Tone | undefined): string {
  if (tone === 'highlight') return palette.highlight;
  if (tone === 'neutral' || tone === undefined) return palette.neutral;
  return paletteSeries(palette, tone);
}

function standard(color: string, roughness = 0.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

/** Builds the meshes of an actor, standing on z = 0 and facing -y. */
function actorMesh(kind: ActorKind, tint: string, palette: ScenePalette): THREE.Group {
  const group = new THREE.Group();
  const light = new THREE.Color(tint).lerp(new THREE.Color(palette.surface), 0.35).getStyle();
  switch (kind) {
    case 'person': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.95, 24), standard(tint));
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.48;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), standard(light, 0.5));
      head.position.z = 1.2;
      group.add(body, head);
      break;
    }
    case 'box': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), standard(tint, 0.8));
      box.position.z = 0.3;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), standard(light, 0.8));
      band.position.z = 0.3;
      group.add(box, band);
      break;
    }
    case 'ball': {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 18), standard(tint, 0.35));
      ball.position.z = 0.28;
      group.add(ball);
      break;
    }
    case 'coin': {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.06, 36),
        standard(tint, 0.3),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.z = 0.03;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 36), standard(light, 0.3));
      rim.position.z = 0.065;
      group.add(coin, rim);
      break;
    }
    case 'bus': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.0), standard(tint, 0.5));
      body.position.z = 0.75;
      const windows = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.92, 0.3), standard(light, 0.2));
      windows.position.z = 0.95;
      group.add(body, windows);
      for (const x of [-0.75, 0.75]) {
        for (const y of [-0.45, 0.45]) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.2, 0.14, 20),
            standard(palette.text, 0.9),
          );
          wheel.position.set(x, y, 0.2);
          group.add(wheel);
        }
      }
      break;
    }
    case 'marker': {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.4, 36),
        new THREE.MeshBasicMaterial({ color: tint, side: THREE.DoubleSide }),
      );
      ring.position.z = 0.01;
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 16), standard(tint));
      pin.rotation.x = -Math.PI / 2;
      pin.position.z = 0.25;
      group.add(ring, pin);
      break;
    }
  }
  return group;
}

function propMesh(prop: StoryProp, palette: ScenePalette): THREE.Object3D {
  const [w, d, h] = prop.size ?? [1, 1, 1];
  const group = new THREE.Group();
  switch (prop.kind) {
    case 'counter': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), standard(palette.border, 0.8));
      base.position.z = h / 2;
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.08, d * 1.08, 0.08),
        standard(palette.muted, 0.5),
      );
      top.position.z = h + 0.04;
      group.add(base, top);
      break;
    }
    case 'door': {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, h), standard(palette.muted));
        post.position.set((side * w) / 2, 0, h / 2);
        group.add(post);
      }
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, 0.14, 0.14),
        standard(palette.muted),
      );
      lintel.position.z = h;
      group.add(lintel);
      break;
    }
    case 'lane': {
      const lane = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({ color: palette.grid, side: THREE.DoubleSide }),
      );
      lane.position.z = 0.004;
      group.add(lane);
      break;
    }
    case 'shelf': {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(w, d, 0.08),
        standard(palette.border, 0.7),
      );
      shelf.position.z = h;
      group.add(shelf);
      break;
    }
    case 'post': {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, h, 12),
        standard(palette.muted),
      );
      post.rotation.x = Math.PI / 2;
      post.position.z = h / 2;
      group.add(post);
      break;
    }
  }
  group.position.set(prop.at[0], prop.at[1], prop.at[2]);
  return group;
}

/**
 * Stage for the objects of the story told by a concept: people who arrive
 * and queue, boxes on a line, coins, buses. Actors are matched by id, so
 * changing their target makes them walk there; new actors appear at from.
 */
export const storyBuilder: SceneBuilder<StorySpec> = ({ root, labels, reducedMotion }) => {
  const actors = new Map<string, ActorState>();
  const carried = new Map<string, THREE.Vector3>();
  let set: THREE.Group | null = null;
  let palette: ScenePalette | null = null;
  let sceneryRef: readonly StoryProp[] | undefined;
  let floorRef: readonly [number, number] | undefined;

  function buildSet(spec: StorySpec, colors: ScenePalette) {
    if (set) disposeGroup(set);
    const next = new THREE.Group();
    const [width, depth] = spec.floor ?? DEFAULT_FLOOR;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshStandardMaterial({ color: colors.surface2, roughness: 0.95 }),
    );
    next.add(floor);
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, depth)),
      new THREE.LineBasicMaterial({ color: colors.border }),
    );
    edge.position.z = 0.002;
    next.add(edge);
    for (const prop of spec.scenery ?? []) {
      next.add(propMesh(prop, colors));
      if (prop.label) {
        const h = prop.size?.[2] ?? 1;
        labels.add(prop.label, [prop.at[0], prop.at[1], prop.at[2] + h + PROP_LABEL_LIFT], {
          size: PROP_LABEL_SIZE,
          weight: 600,
          plate: true,
          color: (p) => p.muted,
        });
      }
    }
    root.add(next);
    set = next;
  }

  function removeActor(state: ActorState) {
    disposeGroup(state.group);
    if (state.label) labels.remove(state.label);
  }

  function placeLabel(state: ActorState) {
    if (!state.label) return;
    const p = state.group.position;
    state.label.setPosition([p.x, p.y, LABEL_HEIGHT[state.spec.kind] * (state.spec.scale ?? 1)]);
  }

  return {
    update(spec, colors) {
      const themeChanged = colors !== palette;
      if (themeChanged || spec.scenery !== sceneryRef || spec.floor !== floorRef) {
        if (themeChanged) {
          // Meshes are rebuilt with the new colors where the actors stand now, so a
          // theme change never restarts a walk.
          for (const [id, state] of actors) {
            carried.set(id, state.group.position.clone());
            removeActor(state);
          }
          actors.clear();
        }
        labels.clear();
        for (const state of actors.values()) state.label = null;
        buildSet(spec, colors);
        palette = colors;
        sceneryRef = spec.scenery;
        floorRef = spec.floor;
      }
      const seen = new Set<string>();
      for (const actor of spec.actors) {
        seen.add(actor.id);
        let state = actors.get(actor.id);
        const changedLook =
          state &&
          (state.spec.kind !== actor.kind ||
            state.spec.tone !== actor.tone ||
            state.spec.scale !== actor.scale);
        if (!state || changedLook) {
          const start =
            state?.group.position.clone() ??
            carried.get(actor.id) ??
            new THREE.Vector3(...(actor.from ?? actor.at));
          carried.delete(actor.id);
          if (state) removeActor(state);
          const group = actorMesh(actor.kind, toneColor(colors, actor.tone), colors);
          group.scale.setScalar(actor.scale ?? 1);
          group.position.copy(start);
          group.userData.actorId = actor.id;
          root.add(group);
          state = {
            spec: actor,
            group,
            label: null,
            target: new THREE.Vector3(),
            phase: actors.size * 0.7,
          };
          actors.set(actor.id, state);
        }
        state.spec = actor;
        state.target.set(...actor.at);
        if (reducedMotion()) state.group.position.copy(state.target);
        if (actor.label) {
          if (!state.label) {
            state.label = labels.add(actor.label, [0, 0, 0], {
              size: ACTOR_LABEL_SIZE,
              weight: 600,
              plate: true,
            });
          } else state.label.setText(actor.label);
        } else if (state.label) {
          labels.remove(state.label);
          state.label = null;
        }
        placeLabel(state);
      }
      for (const [id, state] of actors) {
        if (seen.has(id)) continue;
        removeActor(state);
        actors.delete(id);
      }
    },
    frame(seconds) {
      let moving = false;
      const k = 1 - Math.exp(-WALK_RATE * seconds);
      for (const state of actors.values()) {
        const p = state.group.position;
        const gap = state.target.clone().sub(p);
        gap.z = 0;
        if (gap.length() < SETTLED) {
          p.set(state.target.x, state.target.y, state.target.z);
        } else {
          moving = true;
          p.x += gap.x * k;
          p.y += gap.y * k;
          state.phase += seconds * BOB_FREQUENCY;
          // People bob while walking so the motion reads as steps, not sliding.
          p.z =
            state.target.z +
            (state.spec.kind === 'person' ? Math.abs(Math.sin(state.phase)) * BOB_HEIGHT : 0);
        }
        placeLabel(state);
      }
      return moving;
    },
    hover(raycaster): HoverInfo | null {
      const groups = [...actors.values()].map((state) => state.group);
      const hit = raycaster.intersectObjects(groups, true)[0];
      if (!hit) return null;
      let object: THREE.Object3D | null = hit.object;
      while (object && object.userData.actorId === undefined) object = object.parent;
      const state = object ? actors.get(String(object.userData.actorId)) : undefined;
      if (!state?.spec.description) return null;
      return { lines: [state.spec.description], value: state.spec.id };
    },
    dispose() {
      for (const state of actors.values()) removeActor(state);
      actors.clear();
      if (set) disposeGroup(set);
    },
  };
};

export default storyBuilder;
