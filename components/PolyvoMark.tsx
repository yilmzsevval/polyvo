import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';

// Polyvo symbol: a speech-bubble "P" with three voice bars cut out.
// Source: assets/brand/polyvo-symbol.svg (brand guide: docs/BRAND.md).
const MARK = 'M16 40 A28 28 0 0 1 44 12 H56 A28 28 0 0 1 56 68 H38 V79 A11 11 0 0 1 16 79 Z M45.5 33 a3.5 3.5 0 0 1 3.5 3.5 v7 a3.5 3.5 0 0 1 -7 0 v-7 a3.5 3.5 0 0 1 3.5 -3.5 Z M56.5 26 a3.5 3.5 0 0 1 3.5 3.5 v21 a3.5 3.5 0 0 1 -7 0 v-21 a3.5 3.5 0 0 1 3.5 -3.5 Z M67.5 31 a3.5 3.5 0 0 1 3.5 3.5 v11 a3.5 3.5 0 0 1 -7 0 v-11 a3.5 3.5 0 0 1 3.5 -3.5 Z';

export function PolyvoMark({ size = 24, color = colors.blue }: { size?: number; color?: string }) {
  return (
    <Svg width={size * (80 / 90)} height={size} viewBox="10 6 80 90" accessibilityLabel="Polyvo">
      <Path d={MARK} fill={color} fillRule="evenodd" />
    </Svg>
  );
}
