import { utf8Decode, utf8Encode } from './encoding';

describe('UTF-8 helpers', () => {
  it.each(['', 'plain ascii', 'Ana Núñez', 'porción', '€ 2,50', 'emoji 🏋️‍♀️ 💪'])(
    'round-trips %p like Node does',
    (text) => {
      const bytes = utf8Encode(text);
      expect(Array.from(bytes)).toEqual(Array.from(Buffer.from(text, 'utf8')));
      expect(utf8Decode(bytes)).toBe(text);
    },
  );

  it('rejects malformed input', () => {
    expect(() => utf8Decode(Uint8Array.from([0xc3]))).toThrow('Invalid UTF-8');
    expect(() => utf8Decode(Uint8Array.from([0x80]))).toThrow('Invalid UTF-8');
  });
});
