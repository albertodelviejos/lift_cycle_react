import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import { createFakeBackend, createTestClient, fakeSession } from '@test/fakeSupabase';
import { profileRow, programRow, USER_ID } from '@test/fixtures';
import { renderApp } from '@test/renderApp';

import { createMemoryStore } from '@/lib/storage/kv';

function signedOutApp() {
  const backend = createFakeBackend();
  const supabase = createTestClient(backend);
  return { backend, services: { supabase, store: createMemoryStore() } };
}

function serveAccount(backend: ReturnType<typeof createFakeBackend>) {
  backend.on('GET', '/rest/v1/users', { body: profileRow() });
  backend.on('GET', '/rest/v1/exercises', { body: [] });
  backend.on('GET', '/rest/v1/programs', { body: [programRow()] });
}

describe('login', () => {
  it('shows the Flutter field errors before calling the server', async () => {
    const { backend, services } = signedOutApp();
    const user = userEvent.setup();
    await renderApp(services);

    await user.press(screen.getByTestId('login-submit'));
    expect(screen.getByText('Enter your email')).toBeOnTheScreen();
    expect(screen.getByText('Enter your password')).toBeOnTheScreen();

    await user.type(screen.getByTestId('login-email'), 'me.example.test');
    await user.type(screen.getByTestId('login-password'), '12345');
    expect(screen.getByText('Invalid email')).toBeOnTheScreen();
    expect(screen.getByText('At least 6 characters')).toBeOnTheScreen();
    expect(backend.requestsTo('/auth/v1/token')).toHaveLength(0);
  });

  it('shows the sign-in error and stays on the login screen', async () => {
    const { backend, services } = signedOutApp();
    backend.on('POST', '/auth/v1/token', {
      status: 400,
      body: { error_code: 'invalid_credentials', msg: 'Invalid login credentials' },
    });
    const user = userEvent.setup();
    await renderApp(services);

    await user.type(screen.getByTestId('login-email'), 'me@example.test');
    await user.type(screen.getByTestId('login-password'), 'wrong-password');
    await user.press(screen.getByTestId('login-submit'));

    expect(
      await screen.findByText("Couldn't sign in. Check your email and password."),
    ).toBeOnTheScreen();
  });

  it('opens Today with the active program after signing in', async () => {
    const { backend, services } = signedOutApp();
    backend.on('POST', '/auth/v1/token', { body: fakeSession(USER_ID, 'me@example.test') });
    serveAccount(backend);
    const user = userEvent.setup();
    await renderApp(services);

    await user.type(screen.getByTestId('login-email'), ' me@example.test ');
    await user.type(screen.getByTestId('login-password'), 'secret-password');
    await user.press(screen.getByTestId('login-submit'));

    expect(await screen.findByTestId('active-program')).toHaveTextContent('Full Body (starter)');
    expect(backend.requestsTo('/auth/v1/token')[0]?.body).toMatchObject({
      email: 'me@example.test',
    });
  });
});

describe('register', () => {
  it('checks the confirmation and goes back to login when the email must be confirmed', async () => {
    const { backend, services } = signedOutApp();
    const { user: account } = fakeSession(USER_ID);
    backend.on('POST', '/auth/v1/signup', { body: account });
    const user = userEvent.setup();
    await renderApp(services, { initialUrl: '/register' });

    await user.type(screen.getByTestId('register-email'), 'new@example.test');
    await user.type(screen.getByTestId('register-password'), 'secret-password');
    await user.type(screen.getByTestId('register-confirm'), 'other-password');
    await user.press(screen.getByTestId('register-submit'));
    expect(screen.getByText("Passwords don't match")).toBeOnTheScreen();
    expect(backend.requestsTo('/auth/v1/signup')).toHaveLength(0);

    await user.clear(screen.getByTestId('register-confirm'));
    await user.type(screen.getByTestId('register-confirm'), 'secret-password');
    await user.press(screen.getByTestId('register-submit'));

    expect(
      await screen.findByText('Check your email to confirm your account before signing in.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Welcome back')).toBeOnTheScreen();
  });

  // register_screen.dart: one eye, on Password, shows or hides both passwords.
  it('shows and hides both passwords with the one eye', async () => {
    await renderApp(signedOutApp().services, { initialUrl: '/register' });

    expect(screen.getAllByRole('button', { name: 'Show password' })).toHaveLength(1);
    expect(screen.getByTestId('register-password')).toHaveProp('secureTextEntry', true);
    expect(screen.getByTestId('register-confirm')).toHaveProp('secureTextEntry', true);

    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByTestId('register-password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByTestId('register-confirm')).toHaveProp('secureTextEntry', false);
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeOnTheScreen();
  });

  it('shows the sign-up error', async () => {
    const { backend, services } = signedOutApp();
    backend.on('POST', '/auth/v1/signup', {
      status: 422,
      body: { error_code: 'user_already_exists', msg: 'User already registered' },
    });
    const user = userEvent.setup();
    await renderApp(services, { initialUrl: '/register' });

    await user.type(screen.getByTestId('register-email'), 'taken@example.test');
    await user.type(screen.getByTestId('register-password'), 'secret-password');
    await user.type(screen.getByTestId('register-confirm'), 'secret-password');
    await user.press(screen.getByTestId('register-submit'));

    expect(
      await screen.findByText("Couldn't create the account. Try a different email."),
    ).toBeOnTheScreen();
  });
});

describe('session', () => {
  it('opens the app straight away with a stored session, and seeds an empty account', async () => {
    const backend = createFakeBackend();
    const storage = createMemoryStore();
    backend.on('POST', '/auth/v1/token', { body: fakeSession(USER_ID) });
    const first = createTestClient(backend, {
      getItem: (k) => storage.getItem(k),
      setItem: (k, v) => storage.setItem(k, v),
      removeItem: (k) => storage.removeItem(k),
    });
    await first.auth.signInWithPassword({ email: 'me@example.test', password: 'secret' });

    // A new app run reads the session from storage.
    const supabase = createTestClient(backend, {
      getItem: (k) => storage.getItem(k),
      setItem: (k, v) => storage.setItem(k, v),
      removeItem: (k) => storage.removeItem(k),
    });
    backend.on('GET', '/rest/v1/users', { body: profileRow() });
    backend.once('GET', '/rest/v1/exercises', { body: [] });
    backend.once('GET', '/rest/v1/programs', { body: [] });
    backend.on('POST', '/rest/v1/rpc/seed_starter_training', { body: true });
    backend.on('GET', '/rest/v1/exercises', { body: [] });
    backend.on('GET', '/rest/v1/programs', { body: [programRow()] });
    await renderApp({ supabase, store: createMemoryStore() });

    expect(await screen.findByTestId('active-program')).toHaveTextContent('Full Body (starter)');
    expect(backend.requestsTo('/rest/v1/rpc/seed_starter_training')).toHaveLength(1);
    await act(async () => {
      await supabase.auth.signOut({ scope: 'local' });
    });
    expect(await screen.findByText('Welcome back')).toBeOnTheScreen();
  });
});
