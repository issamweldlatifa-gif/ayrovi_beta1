/** Social identity: the v10 « a. » mark ALONE — yellow disc + ink a, transparent around.
 * NO tile, NO surround (owner 05:22: « ليس هناك حول ايقونة أي سواد ») — the same rendering as
 * /media/logo-zayrovi-avatar.svg on the web. The app icon and splash follow the same rule. */
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { BRAND_LOGO } from './brandSymbol';
import { BRAND } from './tokens.generated';

export const OFFICIAL_AVATAR = { reel: 28, publication: 32 } as const;
const TILE = 1800;

export function OfficialAvatar({ size, testID }: { size: number; testID?: string }) {
  return (
    <View testID={testID} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${TILE} ${TILE}`}>
        <G transform={`translate(${(TILE - TILE * (BRAND_LOGO.width / 260)) / 2} 0) scale(${TILE / 260})`}>
          <Path d={BRAND_LOGO.disc} fill={BRAND.yellow} />
          <Path d={BRAND_LOGO.ring} fill={BRAND.black} fillRule={"evenodd" as never} />
          <Path d={BRAND_LOGO.stem} fill={BRAND.black} />
          <Path d={BRAND_LOGO.pupil} fill={BRAND.black} />
        </G>
      </Svg>
    </View>
  );
}
