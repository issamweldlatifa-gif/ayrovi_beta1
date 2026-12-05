import { Animated } from "react-native";
import { render } from "@testing-library/react-native";
import Svg, { Path } from "react-native-svg";
import type { ReactTestInstance } from "react-test-renderer";
import {
  BrandLogo,
  BrandMark,
  BrandSymbol,
  LOGO_SIZE,
  brandLogoWidth,
  brandSymbolWidthForRadius,
  brandToneForInk,
} from "../../src/design/BrandMark";
import { BrandLoadingIndicator, RING } from "../../src/design/LoadingScreen";
import { BRAND_LOGO, BRAND_MARK } from "../../src/design/brandSymbol";
import { BRAND } from "../../src/design/tokens.generated";
import { ReelPublisher } from "../../src/features/reels/ReelPublisher";

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const mockReduceMotion = jest.fn(() => false);
let mockMode: "light" | "dark" = "light";
jest.mock("../../src/design/motion", () => ({
  useReduceMotion: () => mockReduceMotion(),
}));
jest.mock("../../src/design/theme", () => ({
  useTheme: () => ({
    mode: mockMode,
    colors: { ink: "#0A0A0A", muted: "#666666", line: "#E5E5E5", surface: "#FFFFFF", onMedia: "#FFFFFF" },
    text: () => ({}),
    isRTL: false,
  }),
}));

/** The <Svg> that draws the given contour. */
const svgDrawing = (root: ReturnType<typeof render>, d: string): ReactTestInstance =>
  root.UNSAFE_getAllByType(Svg).find((s) => s.findAll((n) => n.type === Path && n.props.d === d).length > 0)!;
const fills = (root: ReturnType<typeof render>) =>
  root.UNSAFE_getAllByType(Path).map((p) => [p.props.d, p.props.fill]);

afterEach(() => {
  jest.restoreAllMocks();
  mockReduceMotion.mockReturnValue(false);
  mockMode = "light";
});

describe("official « a. » logo (v10)", () => {
  it("draws the light master on light surfaces: yellow disc, ink a (annulus, stem, pupil)", () => {
    const result = render(<BrandLogo height={32} />);
    expect(fills(result)).toEqual([
      [BRAND_LOGO.disc, BRAND.yellow],
      [BRAND_LOGO.ring, BRAND.black],
      [BRAND_LOGO.stem, BRAND.black],
      [BRAND_LOGO.pupil, BRAND.black],
    ]);
    expect(BRAND.yellow).toBe("#FBB80F");
  });

  it("draws the dark master (white a) in the dark theme or on demand — the disc stays yellow", () => {
    mockMode = "dark";
    const themed = render(<BrandLogo />);
    expect(fills(themed)[1]).toEqual([BRAND_LOGO.ring, BRAND.white]);
    mockMode = "light";
    const forced = render(<BrandLogo tone="dark" />);
    expect(fills(forced)).toEqual([
      [BRAND_LOGO.disc, BRAND.yellow],
      [BRAND_LOGO.ring, BRAND.white],
      [BRAND_LOGO.stem, BRAND.white],
      [BRAND_LOGO.pupil, BRAND.white],
    ]);
  });

  it("never distorts the logo: width always follows the master ratio", () => {
    for (const h of [LOGO_SIZE.min, LOGO_SIZE.header, LOGO_SIZE.home, LOGO_SIZE.auth]) {
      const svg = svgDrawing(render(<BrandLogo height={h} />), BRAND_LOGO.disc);
      expect(svg.props.height).toBe(h);
      expect(svg.props.width).toBeCloseTo((h * BRAND_LOGO.width) / BRAND_LOGO.height, 1);
      expect(svg.props.viewBox).toBe(BRAND_LOGO.viewBox);
    }
    expect(brandLogoWidth(1000)).toBe(1000); // the v10 master is square (disc box 260 × 260)
    expect(LOGO_SIZE.home).toBeGreaterThan(LOGO_SIZE.header);
  });

  it("the v10 mark: an even-odd annulus (two subpaths) whose counter keeps the pupil clear of the ring", () => {
    expect(BRAND_LOGO.ring).not.toBe(BRAND_LOGO.disc);
    expect(BRAND_LOGO.ring.match(/M/g)).toHaveLength(2); // annulus: outer edge + knocked-out counter
    // the pupil (r 16.7 at the owner's 7.9, 9.7 offset) stays strictly inside the counter (r 35.2)
    const [px, py] = [121.2 + 16.7 - 130, 139.7 - 130];
    expect(Math.hypot(px, py) + 16.7).toBeLessThan(35.2);
    expect(Math.hypot(px, py)).toBeGreaterThan(0); // and visibly OFF-centre (it « looks »)
  });

  it("picks the rendering from the surface's ink", () => {
    expect(brandToneForInk("#FFFFFF")).toBe("dark");
    expect(brandToneForInk("#fff")).toBe("dark");
    expect(brandToneForInk("#0A0A0A")).toBe("light");
    expect(brandToneForInk("currentColor")).toBe("light");
  });

  it("BrandMark keeps the full logo by default and the symbol alone without the name", () => {
    const result = render(<BrandMark size={30} />);
    expect(result.UNSAFE_getAllByType(Path)).toHaveLength(4);
    result.rerender(<BrandMark size={30} withName={false} />);
    expect(fills(result)).toEqual([
      [BRAND_MARK.disc, BRAND.yellow],
      [BRAND_MARK.ring, BRAND.black],
      [BRAND_MARK.stem, BRAND.black],
      [BRAND_MARK.pupil, BRAND.black],
    ]);
  });
});

describe("loading and avatar", () => {
  it("shows the stationary yellow symbol while the arc turns, and stops on unmount", () => {
    const animation = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
    const loop = jest.spyOn(Animated, "loop").mockReturnValue(animation);
    const result = render(<BrandLoadingIndicator size={64} />);
    expect(result.UNSAFE_getAllByType(Path).find((p) => p.props.d === BRAND_MARK.disc)?.props.fill).toBe(BRAND.yellow);
    expect(loop).toHaveBeenCalledTimes(1);
    expect(animation.start).toHaveBeenCalledTimes(1);
    result.unmount();
    expect(animation.stop).toHaveBeenCalledTimes(1);
  });

  it("keeps the symbol visible without animating under reduced motion", () => {
    mockReduceMotion.mockReturnValue(true);
    const loop = jest.spyOn(Animated, "loop");
    const result = render(<BrandLoadingIndicator size={64} />);
    expect(result.UNSAFE_getAllByType(Path).some((p) => p.props.d === BRAND_MARK.disc)).toBe(true);
    expect(loop).not.toHaveBeenCalled();
  });

  it("keeps the symbol's circle clear of the loading arc", () => {
    const result = render(<BrandLoadingIndicator />);
    const width = svgDrawing(result, BRAND_MARK.disc).props.width as number;
    expect(width).toBe(brandSymbolWidthForRadius(RING.symbolRadius));
    expect(width / 2).toBeLessThanOrEqual(RING.size / 2 - RING.arc - 6);
    expect(render(<BrandSymbol width={40} />).UNSAFE_getByType(Svg).props.height).toBe(40);
  });

  it("draws the official social avatar: the mark ALONE — no tile, no surround (owner 05:22)", () => {
    const result = render(<ReelPublisher />);
    const paths = result.UNSAFE_getAllByType(Path);
    expect(paths.map(path => [path.props.d, path.props.fill])).toEqual([
      [BRAND_LOGO.disc, BRAND.yellow], [BRAND_LOGO.ring, BRAND.black], [BRAND_LOGO.stem, BRAND.black], [BRAND_LOGO.pupil, BRAND.black],
    ]);
    const tile = result.getByTestId("reel-publisher-avatar", { includeHiddenElements: true });
    expect(tile.props.style).toMatchObject({ width: 28, height: 28 });
    expect((tile.props.style as { backgroundColor?: string }).backgroundColor).toBeUndefined();
  });
});
