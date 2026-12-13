import { screen, userEvent } from '@testing-library/react-native';
import { profileRow, programRow, signedInClient } from '@test/fixtures';
import { renderApp } from '@test/renderApp';
import { useColorScheme } from 'react-native';

import { createMemoryStore } from '@/lib/storage/kv';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));

const tabs = [
  { id: 'tab-index', check: () => screen.getByText('Your next rep.') },
  { id: 'tab-programs', check: () => screen.getByRole('header', { name: 'Program' }) },
  { id: 'tab-history', check: () => screen.getByRole('header', { name: 'History' }) },
  { id: 'tab-progress', check: () => screen.getByRole('header', { name: 'Progress' }) },
  { id: 'tab-food', check: () => screen.getByRole('header', { name: 'Food' }) },
];

// ui_test.dart: "main screens dark=$dark at $width". Layout at 320 pt with large text is checked
// on the simulator (Jest has no layout); here every tab must render without an error.
describe.each(['light', 'dark'] as const)('the five tabs in %s mode', (scheme) => {
  it.each([390, 320])('render at %i pt', async (width) => {
    jest.mocked(useColorScheme).mockReturnValue(scheme);
    const errors = jest.spyOn(console, 'error');
    const { backend, client } = await signedInClient();
    backend.on('GET', '/rest/v1/users', { body: profileRow() });
    backend.on('GET', '/rest/v1/exercises', { body: [] });
    backend.on('GET', '/rest/v1/programs', {
      body: [programRow({ name: 'Jeff Nippard - Pure Bodybuilding 2' })],
    });
    const user = userEvent.setup();
    await renderApp({ supabase: client, store: createMemoryStore() }, { width });

    expect(await screen.findByTestId('active-program')).toHaveTextContent(
      'Jeff Nippard - Pure Bodybuilding 2',
    );
    for (const tab of tabs) {
      await user.press(screen.getByTestId(tab.id));
      expect(tab.check()).toBeOnTheScreen();
    }
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
