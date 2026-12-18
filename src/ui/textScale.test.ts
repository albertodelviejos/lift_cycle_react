import { correctTextStyle, flutterTextScale, textScaleCorrection } from './textScale';

describe('text scale', () => {
  it('keeps the standard iOS sizes, which both frameworks scale alike', () => {
    for (const scale of [0.823, 0.882, 0.941, 1, 1.118, 1.235, 1.353]) {
      expect(flutterTextScale(scale)).toBe(scale);
      expect(textScaleCorrection(scale)).toBe(1);
    }
  });

  it("uses Flutter's scale for the accessibility sizes", () => {
    expect(flutterTextScale(1.786)).toBeCloseTo(28 / 17);
    // accessibility-extra-large, the simulator's large-text mode
    expect(flutterTextScale(2.643)).toBeCloseTo(2.353, 3);
    expect(flutterTextScale(3.571)).toBeCloseTo(53 / 17);
    expect(textScaleCorrection(2.643)).toBeCloseTo(2.353 / 2.643, 3);
  });

  it('needs no correction when both scales pass the clamp', () => {
    expect(textScaleCorrection(2.643, 1.34)).toBe(1);
    expect(textScaleCorrection(1.786, 1.3)).toBe(1);
  });

  it('corrects the font size and line height, not the letter spacing', () => {
    expect(
      correctTextStyle(
        [{ fontSize: 16, lineHeight: 24, letterSpacing: 0.5 }, { color: 'red' }],
        0.5,
      ),
    ).toEqual({ fontSize: 8, lineHeight: 12, letterSpacing: 0.5, color: 'red' });
    expect(correctTextStyle({ color: 'red' }, 0.5)).toEqual({ color: 'red', fontSize: 7 });
    const style = { fontSize: 16 };
    expect(correctTextStyle(style, 1)).toBe(style);
  });
});
