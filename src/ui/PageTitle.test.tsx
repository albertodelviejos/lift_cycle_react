import { render, screen } from '@testing-library/react-native';

import { MAX_TITLE_FONT_SCALE, PageTitle } from './PageTitle';

describe('PageTitle', () => {
  // The simulator's accessibility-extra-large pass first showed "Create…", then, with
  // adjustsFontSizeToFit, no title at all. Flutter's AppBar caps the title's scaling instead.
  it('keeps one line and caps text scaling like the Flutter app bar', async () => {
    await render(<PageTitle title="Create account" />);

    const title = screen.getByRole('header', { name: 'Create account' });
    expect(title).toHaveProp('numberOfLines', 1);
    expect(title).toHaveProp('maxFontSizeMultiplier', 1.34);
    expect(MAX_TITLE_FONT_SCALE).toBe(1.34);
  });
});
