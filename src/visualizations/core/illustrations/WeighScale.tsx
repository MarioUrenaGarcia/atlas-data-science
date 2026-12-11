import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { PAPER, toneColor } from './tones.ts';

interface WeighScaleProps extends IllustrationProps {
  /** Display text, already formatted with its unit ("72.4 kg"). */
  reading?: string;
}

/** Floor scale with a digital display, 44 units wide. */
export function WeighScale({ reading, tone = 'neutral', ...rest }: WeighScaleProps) {
  return (
    <Placed {...rest}>
      <rect x={-22} y={-9} width={44} height={9} rx={3} fill={toneColor(tone)} />
      <rect x={-11} y={-7.5} width={22} height={6} rx={1.5} fill={PAPER} />
      {reading && (
        <text className={styles.value} y={-4.5} style={{ fontSize: 5.5 }}>
          {reading}
        </text>
      )}
    </Placed>
  );
}
