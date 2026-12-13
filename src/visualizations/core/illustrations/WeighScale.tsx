import { Placed, type IllustrationProps } from './Placed.tsx';
import styles from './illustrations.module.css';
import { sceneFont } from './sceneText.ts';
import { PAPER, toneColor } from './tones.ts';

interface WeighScaleProps extends IllustrationProps {
  /** Display text, already formatted with its unit ("72.4 kg"). */
  reading?: string;
}

/** Floor scale with a digital display, 44 units wide. */
export function WeighScale({ reading, tone = 'neutral', ...rest }: WeighScaleProps) {
  return (
    <Placed {...rest}>
      <rect x={-26} y={-11} width={52} height={11} rx={3} fill={toneColor(tone)} />
      <rect x={-17} y={-9.5} width={34} height={8} rx={1.5} fill={PAPER} />
      {reading && (
        <text className={styles.value} y={-5.5} style={{ fontSize: sceneFont(7.5) }}>
          {reading}
        </text>
      )}
    </Placed>
  );
}
