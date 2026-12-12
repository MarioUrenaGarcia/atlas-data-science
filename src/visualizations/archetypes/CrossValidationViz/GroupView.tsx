import { useMemo, useState } from 'react';
import { groupAssignment, kFoldAssignment } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { meanAndSd } from './cvCore.ts';
import { FoldGrid } from './FoldGrid.tsx';
import type { CrossValidationConfig } from './schema.ts';

const FOLDS = 5;
const NEW_PATIENTS = 60;
const FOLDS_PER_SECOND = 1.5;
const SPLIT_SALT = 0x6f02;
const NEW_SALT = 0x19c3;
const f3 = (x: number) => formatNumber(x, 3);

interface Measurement {
  group: number;
  x: number;
  z: number;
  y: number;
}

/**
 * Measurements of patients: each patient has an age z, every measurement
 * has a dose x, and the response is a curve in x plus a personal offset
 * that no feature explains. A nearest neighbor model can recognize a
 * patient by its age and copy the offset from another measurement of the
 * same patient, which works only for patients it has seen.
 */
function patients(random: Random, count: number, perPatient: number, offsetSd: number, firstGroup = 0): Measurement[] {
  const result: Measurement[] = [];
  for (let g = 0; g < count; g += 1) {
    const z = random.uniform();
    const offset = random.normal(0, offsetSd);
    for (let m = 0; m < perPatient; m += 1) {
      const x = random.uniform();
      result.push({ group: firstGroup + g, x, z, y: Math.sin(2 * Math.PI * x) + offset + random.normal(0, 0.2) });
    }
  }
  return result;
}

function nearestPrediction(train: readonly Measurement[], p: Measurement): number {
  let best = Infinity;
  let value = 0;
  for (const q of train) {
    const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
    if (d < best) {
      best = d;
      value = q.y;
    }
  }
  return value;
}

function mse(train: readonly Measurement[], test: readonly Measurement[]): number {
  if (test.length === 0) return 0;
  return test.reduce((s, p) => s + (p.y - nearestPrediction(train, p)) ** 2, 0) / test.length;
}

/** Validation error of each fold for the nearest neighbor model. */
function foldMse(data: readonly Measurement[], assignment: readonly number[]): number[] {
  return Array.from({ length: FOLDS }, (_, f) =>
    mse(
      data.filter((_, i) => assignment[i] !== f),
      data.filter((_, i) => assignment[i] === f),
    ),
  );
}

interface GroupViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
}

/**
 * Group cross validation: when several rows come from the same patient,
 * a random split puts measurements of one patient in both training and
 * validation, and the model is rewarded for recognizing patients instead
 * of predicting new ones. Assigning whole patients to folds gives an
 * estimate close to the error on new patients.
 */
export function GroupView({ config, conceptId, title }: GroupViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('pacientes', 'Número de pacientes', 'G', 10, 40, 1, initial.pacientes ?? 15, 0),
      num('mediciones', 'Mediciones por paciente', 'm', 2, 8, 1, initial.mediciones ?? 4, 0),
      num('efecto', 'Variación entre pacientes', 'τ', 0, 1.5, 0.05, initial.efecto ?? 0.8, 2),
      { type: 'toggle' as const, key: 'grupos', label: 'Asignar pacientes completos a cada pliegue', default: (initial.grupos ?? 0) === 1 },
    ],
    [initial.pacientes, initial.mediciones, initial.efecto, initial.grupos],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const count = Number(v.pacientes);
  const perPatient = Number(v.mediciones);
  const tau = Number(v.efecto);
  const byGroup = Boolean(v.grupos);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => patients(new Random(seed.seed), count, perPatient, tau), [seed.seed, count, perPatient, tau]);
  const fresh = useMemo(
    () => patients(new Random((seed.seed ^ NEW_SALT) >>> 0), NEW_PATIENTS, perPatient, tau, count),
    [seed.seed, perPatient, tau, count],
  );
  const randomFolds = useMemo(() => kFoldAssignment(data.length, FOLDS, new Random((seed.seed ^ SPLIT_SALT) >>> 0)), [data, seed.seed]);
  const groupFolds = useMemo(
    () => groupAssignment(data.map((d) => d.group), FOLDS, new Random((seed.seed ^ SPLIT_SALT) >>> 0)),
    [data, seed.seed],
  );
  const randomErrors = useMemo(() => foldMse(data, randomFolds), [data, randomFolds]);
  const groupErrors = useMemo(() => foldMse(data, groupFolds), [data, groupFolds]);
  const newError = useMemo(() => mse(data, fresh), [data, fresh]);
  const assignment = byGroup ? groupFolds : randomFolds;
  const errors = byGroup ? groupErrors : randomErrors;
  const [active, setActive] = useState(0);
  const playback = usePlayback({
    step: () => setActive((a) => Math.min(FOLDS - 1, a + 1)),
    reset: () => setActive(0),
    rate: FOLDS_PER_SECOND,
    done: active >= FOLDS - 1,
    autoplay: false,
  });
  const randomCv = meanAndSd(randomErrors).mean;
  const groupCv = meanAndSd(groupErrors).mean;
  const description =
    `${count} pacientes con ${perPatient} mediciones cada uno. Validación cruzada al azar ${f3(randomCv)}, por pacientes ${f3(groupCv)}; ` +
    `error real en ${NEW_PATIENTS} pacientes nuevos ${f3(newError)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Validación cruzada al azar', value: f3(randomCv), color: byGroup ? undefined : DATA_COLORS.secondary },
        { label: 'Validación cruzada por pacientes', value: f3(groupCv), color: byGroup ? DATA_COLORS.secondary : undefined },
        { label: 'Error en pacientes nuevos', value: f3(newError), color: DATA_COLORS.primary },
        { label: 'Pliegue resaltado', value: `${active + 1} de ${FOLDS}` },
      ]}
      legend={[
        { label: 'Validación', color: DATA_COLORS.secondary },
        { label: 'Entrenamiento', color: DATA_COLORS.primary },
        { label: 'Color de cada paciente (franja inferior)', color: seriesColor(2) },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{CV}_{\\text{azar}} = ${f3(randomCv)},\\quad \\text{CV}_{\\text{pacientes}} = ${f3(groupCv)},\\quad R_{\\text{pacientes nuevos}} = ${f3(newError)}`}
      />
      <FoldGrid
        label={description}
        assignment={assignment}
        folds={FOLDS}
        active={active}
        errors={errors}
        sampleColors={data.map((d) => seriesColor(d.group))}
      />
    </VizFrame>
  );
}
