import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { determinant, multiply, rank, transpose } from '../../../lib/linalg/index.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { RegressionConfig } from './schema.ts';

const COLUMN_NAMES = ['1', 'd_norte', 'd_centro', 'd_sur'];
const TEX_NAMES = ['', 'd_{\\text{norte}}', 'd_{\\text{centro}}', 'd_{\\text{sur}}'];
const STEPS_PER_SECOND = 0.8;
const f2 = (x: number) => formatNumber(x, 2);

/** Region of each of the nine stores and its monthly sales, in thousands of pesos. */
const STORES: { region: number; sales: number }[] = [
  { region: 0, sales: 52 },
  { region: 0, sales: 48 },
  { region: 0, sales: 50 },
  { region: 1, sales: 61 },
  { region: 1, sales: 63 },
  { region: 1, sales: 62 },
  { region: 2, sales: 41 },
  { region: 2, sales: 45 },
  { region: 2, sales: 43 },
];

interface DummyTrapViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * The dummy variable trap. With an intercept, one indicator per category
 * makes the indicators add up to the column of ones, so the design matrix
 * loses rank, X^T X has determinant zero and the coefficients are not
 * identified. The reproduction adds the columns one at a time; the switch
 * drops one indicator, the reference category, and the fit works again.
 */
export function DummyTrapView({ config, title }: DummyTrapViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [{ type: 'toggle' as const, key: 'referencia', label: 'Omitir la indicadora de la región sur', default: (config.valores?.referencia ?? 0) === 1 }],
    [config.valores?.referencia],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, boolean>;
  const dropLast = Boolean(v.referencia);
  const available = dropLast ? 3 : 4;
  const { index, playback } = useStepTimeline({
    count: available - 1,
    rate: STEPS_PER_SECOND,
    resetKey: String(dropLast),
    autoplay: false,
    startAtEnd: true,
  });
  const used = index + 1;
  const indicators = [0, 1, 2].map((r) => STORES.map((s) => (s.region === r ? 1 : 0)));
  const x = designMatrix(indicators.slice(0, used - 1));
  const gram = multiply(transpose(x), x);
  const det = determinant(gram);
  const matrixRank = rank(x);
  const fit = Math.abs(det) > 1e-9 ? ols(x, STORES.map((s) => s.sales)) : null;
  const names = COLUMN_NAMES.slice(0, used);
  const description =
    `Matriz de diseño con las columnas ${names.join(', ')}: rango ${matrixRank} de ${used} columnas y determinante de XᵀX igual a ${f2(det)}. ` +
    (fit ? `Coeficientes ${fit.coefficients.map(f2).join(', ')}.` : 'Las columnas son linealmente dependientes y los coeficientes no están determinados.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Columnas de X', value: names.join(', ') },
        { label: 'Rango de X', value: `${matrixRank} de ${used}`, color: matrixRank < used ? DATA_COLORS.negative : DATA_COLORS.tertiary },
        { label: 'Determinante de XᵀX', value: f2(det) },
        { label: 'Coeficientes', value: fit ? fit.coefficients.map(f2).join(', ') : 'no determinados', color: DATA_COLORS.secondary },
      ]}
      legend={[
        { label: 'Fila de cada tienda en la matriz de diseño', color: DATA_COLORS.primary },
        { label: 'Columnas linealmente dependientes', color: DATA_COLORS.negative },
      ]}
      description={description}
      dataTable={{
        caption: 'Ventas mensuales por tienda',
        columns: ['tienda', 'región', 'ventas (miles de pesos)'],
        rows: STORES.map((s, i) => [String(i + 1), ['norte', 'centro', 'sur'][s.region] ?? '', String(s.sales)]),
      }}
    >
      <FormulaLine
        tex={
          fit
            ? `\\hat{y} = ${fit.coefficients.map((c, i) => `${f2(c)}${i === 0 ? '' : `\\,${TEX_NAMES[i] ?? ''}`}`).join(' + ')}`
            : `\\mathbf{1} = d_{\\text{norte}} + d_{\\text{centro}} + d_{\\text{sur}} \\;\\Rightarrow\\; \\det(\\mathbf{X}^\\top\\mathbf{X}) = 0`
        }
      />
      <MatrixDisplay
        label="Matriz de diseño X, una fila por tienda"
        name="X"
        matrix={x}
        format={(value) => formatNumber(value, 0)}
        cellState={(_, column) => (matrixRank < used && column > 0 ? 'changed' : undefined)}
      />
      <MatrixDisplay label="Matriz XᵀX" name="XᵀX" matrix={gram} format={(value) => formatNumber(value, 0)} />
    </VizFrame>
  );
}
