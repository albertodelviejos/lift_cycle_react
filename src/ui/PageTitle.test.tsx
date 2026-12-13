import { render, screen } from '@testing-library/react-native';
import { act } from 'react';
import { Dimensions } from 'react-native';

import { PageTitle } from './PageTitle';

const original = Dimensions.get('window');

function setFontScale(fontScale: number) {
  act(() => {
    Dimensions.set({ window: { ...original, fontScale } });
  });
}

afterEach(() => {
  act(() => {
    Dimensions.set({ window: original });
  });
});

describe('PageTitle', () => {
  it('keeps to one line at the default text size, like the Flutter app bar', async () => {
    setFontScale(1);
    await render(<PageTitle title="Create account" />);

    expect(screen.getByRole('header', { name: 'Create account' })).toHaveProp('numberOfLines', 1);
  });

  // The simulator's accessibility-extra-large pass first showed "Create…", then, with
  // adjustsFontSizeToFit, no title at all.
  it('wraps with larger text instead of being cut off or shrunk', async () => {
    setFontScale(1);
    await render(<PageTitle title="Create account" />);
    setFontScale(2.643);

    const title = screen.getByRole('header', { name: 'Create account' });
    expect(title).toHaveProp('numberOfLines', 3);
    expect(title).not.toHaveProp('adjustsFontSizeToFit');
  });
});
