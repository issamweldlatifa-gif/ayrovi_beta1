/** Social identity: the v10 « a. » mark on its black round tile — the same rendering as the
 * site's /media/logo-zayrovi-avatar.svg (the SOCIAL_ICON contract of the shared master).
 * The application icon, splash and general headers are independent. */
import { View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { BRAND_LOGO, SOCIAL_ICON } from './brandSymbol';
import { BRAND } from './tokens.generated';

export const OFFICIAL_AVATAR = { reel: 28, publication: 32 } as const;
const TILE = 1800;
const SCALE = (TILE * SOCIAL_ICON.content) / SOCIAL_ICON.width;

export function OfficialAvatar({ size, testID }: { size: number; testID?: string }) {
  return (
    <View testID={testID} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size * SOCIAL_ICON.radius, backgroundColor: BRAND.black }}>
      <Svg width={size} height={size} viewBox={`0 0 ${TILE} ${TILE}`}>
        <Rect width={TILE} height={TILE} rx={TILE * SOCIAL_ICON.radius} fill={BRAND.black} />
        <G transform={`translate(${(TILE - SOCIAL_ICON.width * SCALE) / 2} ${(TILE - SOCIAL_ICON.height * SCALE) / 2}) scale(${SCALE})`}>
          <Path d={BRAND_LOGO.disc} fill={BRAND.yellow} />
          <Path d={BRAND_LOGO.ring} fill={BRAND.white} fillRule={"evenodd" as never} />
          <Path d={BRAND_LOGO.stem} fill={BRAND.white} />
          <Path d={BRAND_LOGO.pupil} fill={BRAND.white} />
        </G>
      </Svg>
    </View>
  );
}
