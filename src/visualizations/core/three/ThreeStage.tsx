import { RotateCcw, RotateCw, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { strings } from '../../../app/strings.ts';
import { Button } from '../../../components/ui/Button.tsx';
import { useIsVisible } from '../useAnimationLoop.ts';
import { useReducedMotion } from '../useReducedMotion.ts';
import { useResponsiveSize } from '../useResponsiveSize.ts';
import { useScenePalette } from './palette.ts';
import type { CameraView, HoverInfo, SceneBuilder, StageHandle } from './runtime.ts';
import styles from './three.module.css';
import { hasWebGL } from './webgl.ts';

export interface ThreeStageProps<P> {
  /**
   * Loads the scene builder. It must be a stable function (declared at module
   * level) that imports a builder module dynamically, so three.js only enters
   * the page when a 3D view is actually shown.
   */
  load: () => Promise<SceneBuilder<P>>;
  props: P;
  view: CameraView;
  /** Short description of the scene for assistive technology. */
  label: string;
  /** Flat view of the same data, shown when WebGL is missing or the scene fails to start. */
  fallback: ReactNode;
  /** Height divided by width. */
  aspect?: number;
  minHeight?: number;
  maxHeight?: number;
  /** Receives the value of the object clicked without dragging. */
  onSelect?: (value: unknown) => void;
  /** HTML drawn over the canvas, such as a clock or a caption. */
  overlay?: ReactNode;
  /** Short note under the scene, such as a warning about clipped peaks. */
  note?: string | null;
}

type Status = 'loading' | 'ready' | 'unsupported' | 'failed';

const DEFAULT_ASPECT = 0.66;
const DEFAULT_MIN_HEIGHT = 280;
const DEFAULT_MAX_HEIGHT = 500;
const ROTATE_STEP = Math.PI / 8;
const ZOOM_STEP = 0.8;
/** Pointer travel below which a press counts as a click instead of a drag. */
const CLICK_TOLERANCE_PX = 5;
/** Tooltip placement: right of and above the pointer, kept inside the stage. */
const TOOLTIP_OFFSET = { x: 14, y: 12 } as const;
/** Matches the max-width of the tooltip in three.module.css plus its padding. */
const TOOLTIP_WIDTH = 190;

const loadRuntime = () => import('./runtime.ts');

interface Tooltip {
  x: number;
  y: number;
  lines: string[];
}

/**
 * WebGL scene with orbit camera inside a visualization. three.js and the
 * scene builder load on demand; colors follow the theme; frames stop while
 * the scene is off screen; reduced motion removes camera easing; and the
 * canvas carries data-viz so the frame can download it as PNG. Without WebGL
 * the fallback is shown instead.
 */
export function ThreeStage<P>({
  load,
  props,
  view,
  label,
  fallback,
  aspect = DEFAULT_ASPECT,
  minHeight = DEFAULT_MIN_HEIGHT,
  maxHeight = DEFAULT_MAX_HEIGHT,
  onSelect,
  overlay,
  note = null,
}: ThreeStageProps<P>) {
  const [containerRef, size] = useResponsiveSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<StageHandle<P> | null>(null);
  const latest = useRef({ props, view, onSelect });
  const pointerDown = useRef<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<Status>(() => (hasWebGL() ? 'loading' : 'unsupported'));
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const palette = useScenePalette();
  const reducedMotion = useReducedMotion();
  const visible = useIsVisible(containerRef);

  const width = Math.max(0, size.width);
  const height = Math.round(Math.min(maxHeight, Math.max(minHeight, width * aspect)));

  useEffect(() => {
    latest.current = { props, view, onSelect };
  });

  useEffect(() => {
    if (status !== 'loading') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    Promise.all([loadRuntime(), load()])
      .then(([runtime, builder]) => {
        if (cancelled) return;
        const stage = runtime.createStage(canvas, builder, {
          view: latest.current.view,
          reducedMotion,
          palette,
          onContextLost: () => setStatus('failed'),
        });
        stageRef.current = stage;
        stage.update(latest.current.props, palette);
        setStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        // A failed chunk load or context creation is shown to the reader with the flat fallback.
        setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
    // The stage is created once; later prop, palette and motion changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, status]);

  useEffect(
    () => () => {
      stageRef.current?.dispose();
      stageRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (status === 'ready') stageRef.current?.update(props, palette);
  }, [props, palette, status]);

  useEffect(() => {
    if (status === 'ready') stageRef.current?.setSize(width, height);
  }, [width, height, status]);

  useEffect(() => {
    if (status === 'ready') stageRef.current?.setActive(visible);
  }, [visible, status]);

  useEffect(() => {
    if (status === 'ready') stageRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion, status]);

  const hoverAt = (event: ReactPointerEvent<HTMLCanvasElement>): HoverInfo | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = event.currentTarget.getBoundingClientRect();
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    return stage.hover(ndcX, ndcY);
  };

  if (status === 'unsupported' || status === 'failed') {
    return (
      <div className={styles.fallback}>
        <p className={styles.fallbackNote} role="note">
          {status === 'unsupported' ? strings.viz3d.unsupported : strings.viz3d.failed}
        </p>
        {fallback}
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div ref={containerRef} className={styles.stage} style={{ height }}>
        <canvas
          ref={canvasRef}
          data-viz=""
          className={styles.canvas}
          role="img"
          aria-label={strings.viz3d.sceneLabel(label)}
          style={{ height }}
          onPointerDown={(event) => {
            pointerDown.current = { x: event.clientX, y: event.clientY };
            setTooltip(null);
          }}
          onPointerUp={(event) => {
            const start = pointerDown.current;
            pointerDown.current = null;
            if (!start) return;
            const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
            if (moved > CLICK_TOLERANCE_PX) return;
            const info = hoverAt(event);
            if (info?.value !== undefined) latest.current.onSelect?.(info.value);
          }}
          onPointerMove={(event) => {
            if (pointerDown.current || event.pointerType === 'touch') return;
            const info = hoverAt(event);
            const rect = event.currentTarget.getBoundingClientRect();
            setTooltip(
              info && info.lines.length > 0
                ? { x: event.clientX - rect.left, y: event.clientY - rect.top, lines: info.lines }
                : null,
            );
          }}
          onPointerLeave={() => setTooltip(null)}
        />
        {status === 'loading' && (
          <p className={styles.loading} role="status">
            {strings.viz3d.loading}
          </p>
        )}
        {overlay && <div className={styles.overlay}>{overlay}</div>}
        {tooltip && (
          <div
            className={styles.tooltip}
            style={{
              left: Math.min(tooltip.x + TOOLTIP_OFFSET.x, Math.max(0, width - TOOLTIP_WIDTH)),
              top: Math.max(0, tooltip.y - TOOLTIP_OFFSET.y),
            }}
            aria-hidden="true"
          >
            {tooltip.lines.map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </div>
        )}
        <div className={styles.tools} role="group" aria-label={strings.viz3d.camera}>
          <Button
            size="small"
            variant="ghost"
            iconOnly
            aria-label={strings.viz3d.rotateLeft}
            title={strings.viz3d.rotateLeft}
            onClick={() => stageRef.current?.rotate(-ROTATE_STEP)}
          >
            <RotateCcw size={16} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="ghost"
            iconOnly
            aria-label={strings.viz3d.rotateRight}
            title={strings.viz3d.rotateRight}
            onClick={() => stageRef.current?.rotate(ROTATE_STEP)}
          >
            <RotateCw size={16} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="ghost"
            iconOnly
            aria-label={strings.viz3d.zoomIn}
            title={strings.viz3d.zoomIn}
            onClick={() => stageRef.current?.zoom(ZOOM_STEP)}
          >
            <ZoomIn size={16} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="ghost"
            iconOnly
            aria-label={strings.viz3d.zoomOut}
            title={strings.viz3d.zoomOut}
            onClick={() => stageRef.current?.zoom(1 / ZOOM_STEP)}
          >
            <ZoomOut size={16} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="ghost"
            iconOnly
            aria-label={strings.viz3d.resetView}
            title={strings.viz3d.resetView}
            onClick={() => stageRef.current?.resetView()}
          >
            <Scan size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>
      <p className={styles.hint}>
        {strings.viz3d.hint}
        {note ? ` ${note}.` : ''}
      </p>
    </div>
  );
}
