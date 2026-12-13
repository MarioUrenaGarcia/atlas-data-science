import { useMemo, useState } from 'react';
import { covariance2, mvnPdf } from '../../lib/distributions/multivariate.ts';
import { Random } from '../../lib/random/index.ts';
import {
  Balance,
  Ball,
  Bus,
  Calendar,
  Car,
  Card,
  Clock,
  Coin,
  Die,
  GasPump,
  Package,
  Part,
  Person,
  PersonRow,
  Scene,
  ScoreCard,
  Sensor,
  Server,
  Shirt,
  Shop,
  Thermometer,
  Urn,
  WeighScale,
} from '../core/illustrations/index.ts';
import {
  Bars3D,
  LinearSpace3D,
  PointCloud3D,
  StoryStage3D,
  SurfacePlot3D,
  type AxisDef,
  type StoryProp,
} from '../core/three/index.ts';

const X: AxisDef = { name: 'x', min: -3, max: 3 };
const Y: AxisDef = { name: 'y', min: -3, max: 3 };
const Z: AxisDef = { name: 'densidad', min: 0, max: 0.25 };
const CLOUD_Z: AxisDef = { name: 'z', min: -3, max: 3 };
const LEVELS = [0.02, 0.06, 0.1, 0.14];
const BAR_Z: AxisDef = { name: 'probabilidad', min: 0, max: 0.5 };
/** Binomial family with n = 8: one row per p, one column per number of successes. */
const BINOMIAL_P = [0.1, 0.3, 0.5, 0.7, 0.9];
const COLUMNS = Array.from({ length: 9 }, (_, k) => String(k));
const ROWS = BINOMIAL_P.map((p) => `p = ${p.toFixed(2)}`);
const choose = (n: number, k: number): number =>
  k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k;
const VALUES = BINOMIAL_P.map((p) =>
  Array.from({ length: 9 }, (_, k) => choose(8, k) * p ** k * (1 - p) ** (8 - k)),
);
const HIGHLIGHT: [number, number][] = [[2, 4]];
const SHEAR: [[number, number, number], [number, number, number], [number, number, number]] = [
  [1, 0.8, 0],
  [0, 1.2, 0],
  [0.3, 0, 0.7],
];
const LINEAR_ARROWS = [
  { to: [1, 0, 0] as const, label: 'A e₁', tone: 0, transformed: true },
  { to: [0, 1, 0] as const, label: 'A e₂', tone: 1, transformed: true },
  { to: [0, 0, 1] as const, label: 'A e₃', tone: 2, transformed: true },
];
const PLANAR: [[number, number], [number, number]] = [
  [2, 1],
  [0, 1],
];
const PLANAR_ARROWS = [
  { to: [1, 0, 0] as const, label: 'A e₁', tone: 0, transformed: true },
  { to: [0, 1, 0] as const, label: 'A e₂', tone: 1, transformed: true },
];
/** f(x, y) = x³ - 3x + y²: a minimum at (1, 0) and a saddle at (-1, 0). */
const CRITICAL_F = (x: number, y: number) => (x ** 3 - 3 * x + y * y) / 8 + 0.5;
const CRITICAL_X: AxisDef = { name: 'x', min: -2, max: 2 };
const CRITICAL_Y: AxisDef = { name: 'y', min: -2, max: 2 };
const CRITICAL_Z: AxisDef = { name: 'f(x, y)', min: 0, max: 1.3 };
const CRITICAL_LEVELS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
const CRITICAL_POINTS = [
  { x: 1, y: 0, label: 'mínimo', tone: 2 },
  { x: -1, y: 0, label: 'silla', tone: 1 },
];
const PARTIAL_SLICES = [
  { axis: 'x' as const, value: 0.5, tone: 0 },
  { axis: 'y' as const, value: 1, tone: 3 },
];
/** Tangent plane at (0.5, 1): f + f_x (x - 0.5) + f_y (y - 1), with f_x = (3x² - 3)/8 and f_y = 2y/8. */
const TANGENT = {
  f: (x: number, y: number) =>
    CRITICAL_F(0.5, 1) + ((3 * 0.25 - 3) / 8) * (x - 0.5) + (2 / 8) * (y - 1),
  tone: 5,
};
const GRADIENT_ARROWS = [
  { from: [0.5, 1] as const, to: [0.5 + 0.281 * 3, 1 - 0.25 * 3] as const, label: '-∇f', tone: 2 },
];
const LINEAR_PLANES = [{ normal: [1, 1, 1] as const, tone: 3, label: 'x + y + z = 0' }];

const SCENERY: StoryProp[] = [
  { kind: 'counter', at: [-5.5, 0, 0], size: [1.2, 2.2, 1.1], label: 'caja' },
  { kind: 'door', at: [6, 0, 0], size: [2, 0.2, 2.3], label: 'entrada' },
  { kind: 'lane', at: [0, 0, 0], size: [10, 1.6, 0] },
];

/**
 * Development gallery of the 3D core and the illustrated elements, to check
 * them in both themes and on small screens without a concept page.
 */
export function EngineGallery() {
  const [rho, setRho] = useState(0.6);
  const [cut, setCut] = useState(0.5);
  const [queue, setQueue] = useState(3);
  const [t, setT] = useState(1);
  const f = useMemo(() => {
    const sigma = covariance2(1, 1, rho);
    return (x: number, y: number) => mvnPdf([x, y], [0, 0], sigma);
  }, [rho]);
  const points = useMemo(() => {
    const random = new Random(7);
    const normal = () => random.normal();
    return Array.from({ length: 300 }, (_, index) => {
      const a = normal();
      const b = normal();
      const c = normal();
      return { x: a, y: 0.7 * a + 0.7 * b, z: 0.5 * a + 0.8 * c, group: index % 2 };
    });
  }, []);
  const actors = useMemo(
    () =>
      Array.from({ length: queue }, (_, index) => ({
        id: `cliente-${index}`,
        kind: 'person' as const,
        at: [-4.2 + index * 1.1, 0, 0] as const,
        from: [6, 0, 0] as const,
        tone: index === queue - 1 ? ('highlight' as const) : 0,
        label: `${index + 1}`,
        description: `Cliente ${index + 1}`,
      })),
    [queue],
  );

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <section>
        <h2>SurfacePlot3D</h2>
        <label>
          ρ = {rho.toFixed(2)}{' '}
          <input
            type="range"
            min={-0.9}
            max={0.9}
            step={0.05}
            value={rho}
            onChange={(event) => setRho(Number(event.target.value))}
          />
        </label>
        <SurfacePlot3D
          label="Densidad normal bivariada"
          f={f}
          x={X}
          y={Y}
          z={Z}
          levels={LEVELS}
          slice={{ axis: 'x', value: cut }}
          point={{ x: cut, y: rho * cut, label: `f = ${f(cut, rho * cut).toFixed(3)}` }}
          onSelect={({ x }) => setCut(Number(x.toFixed(2)))}
        />
      </section>
      <section>
        <h2>SurfacePlot3D con críticos, cortes, plano tangente y gradiente</h2>
        <SurfacePlot3D
          label="Superficie con un mínimo, una silla, dos cortes, el plano tangente y el gradiente"
          f={CRITICAL_F}
          x={CRITICAL_X}
          y={CRITICAL_Y}
          z={CRITICAL_Z}
          levels={CRITICAL_LEVELS}
          points={CRITICAL_POINTS}
          slices={PARTIAL_SLICES}
          secondary={TANGENT}
          arrows={GRADIENT_ARROWS}
        />
      </section>
      <section>
        <h2>LinearSpace3D</h2>
        <label>
          t = {t.toFixed(2)}{' '}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={t}
            onChange={(event) => setT(Number(event.target.value))}
          />
        </label>
        <LinearSpace3D
          label="Rejilla, cubo unidad y esfera unidad deformados por una matriz"
          extent={2}
          matrix={SHEAR}
          t={t}
          grid
          unitCube
          unitSphere
          arrows={LINEAR_ARROWS}
          planes={LINEAR_PLANES}
        />
      </section>
      <section>
        <h2>LinearSpace3D con una matriz 2x2</h2>
        <LinearSpace3D
          label="Rejilla del plano, cuadrado y círculo unidad deformados por una matriz 2x2"
          extent={3}
          matrix={PLANAR}
          t={t}
          grid
          unitCube
          unitSphere
          arrows={PLANAR_ARROWS}
        />
      </section>
      <section>
        <h2>Bars3D</h2>
        <Bars3D
          label="Tabla conjunta"
          columns={COLUMNS}
          rows={ROWS}
          values={VALUES}
          xName="pacientes que mejoran, de 8"
          yName="valor de p"
          z={BAR_Z}
          colorBy="row"
          highlight={HIGHLIGHT}
        />
      </section>
      <section>
        <h2>PointCloud3D</h2>
        <PointCloud3D
          label="Nube trivariada"
          points={points}
          x={X}
          y={Y}
          z={CLOUD_Z}
          groups={['grupo A', 'grupo B']}
          ellipsoid={{
            center: [0, 0, 0],
            covariance: [
              [1, 0.7, 0.5],
              [0.7, 0.98, 0.35],
              [0.5, 0.35, 0.89],
            ],
            probability: 0.9,
          }}
          floorShadow
        />
      </section>
      <section>
        <h2>StoryStage3D</h2>
        <button type="button" onClick={() => setQueue((value) => (value >= 7 ? 1 : value + 1))}>
          Llega un cliente
        </button>
        <StoryStage3D label="Fila de clientes" actors={actors} scenery={SCENERY} />
      </section>
      <section>
        <h2>Ilustraciones</h2>
        <Scene width={720} height={330} floor={120} label="Elementos ilustrados">
          <PersonRow
            x={30}
            y={120}
            people={[
              { stature: 0.9 },
              { stature: 1.1, tone: 1 },
              { stature: 1, tone: 'highlight' },
            ]}
          />
          <Person x={120} y={120} walking tone={2} />
          <Coin x={160} y={120} />
          <Coin x={195} y={120} face="sol" flip={0.3} />
          <Die x={235} y={120} value={5} />
          <Ball x={270} y={120} mark="7" />
          <Urn x={330} y={120} balls={[0, 0, 1, 0, 1, 1, 0, 2, 2, 0, 1, 0]} label="urna" />
          <Card x={400} y={120} rank="A" suit="corazones" />
          <Card x={436} y={120} rank="7" suit="picas" />
          <Part x={480} y={120} />
          <Part x={520} y={120} defective />
          <Sensor x={570} y={120} reading="21.4 °C" active />
          <Thermometer x={620} y={120} level={0.6} reading="24 °C" />
          <Bus x={70} y={240} route="12" />
          <Car x={170} y={240} tone={3} />
          <Clock x={240} y={240} minutes={135} caption="2 h 15 min" />
          <Balance x={310} y={240} tilt={12} left="2 kg" right="3 kg" />
          <WeighScale x={380} y={240} reading="72.4 kg" />
          <Server x={430} y={240} busy={2} />
          <Server x={470} y={240} down />
          <Calendar x={520} y={240} day={14} header="MAR" />
          <Shirt x={570} y={240} sizeLabel="M" />
          <GasPump x={615} y={240} reading="$ 512" />
          <ScoreCard x={660} y={240} score="9.5" />
          <Package x={700} y={240} tag="2 kg" />
          <Shop x={620} y={330} sign="Caja 1" open={0.5} size={0.8} />
        </Scene>
      </section>
    </div>
  );
}
