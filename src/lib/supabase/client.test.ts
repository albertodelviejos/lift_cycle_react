import type { AppState, AppStateStatus } from 'react-native';

import { bindAuthRefreshToAppState } from './client';

function fakeAppState(initial: AppStateStatus) {
  let listener: ((state: AppStateStatus) => void) | undefined;
  const remove = jest.fn();
  const appState = {
    currentState: initial,
    addEventListener: (_type: string, handler: (state: AppStateStatus) => void) => {
      listener = handler;
      return { remove };
    },
  } as unknown as typeof AppState;
  return { appState, remove, emit: (state: AppStateStatus) => listener?.(state) };
}

function fakeClient() {
  const start = jest.fn(() => Promise.resolve());
  const stop = jest.fn(() => Promise.resolve());
  const client = {
    auth: { startAutoRefresh: start, stopAutoRefresh: stop },
  } as unknown as Parameters<typeof bindAuthRefreshToAppState>[0];
  return { client, start, stop };
}

describe('bindAuthRefreshToAppState', () => {
  it('refreshes tokens only while the app is in the foreground', () => {
    const { client, start, stop } = fakeClient();
    const { appState, emit, remove } = fakeAppState('active');

    const unbind = bindAuthRefreshToAppState(client, appState);
    expect(start).toHaveBeenCalledTimes(1);

    emit('background');
    expect(stop).toHaveBeenCalledTimes(1);
    emit('active');
    expect(start).toHaveBeenCalledTimes(2);

    unbind();
    expect(remove).toHaveBeenCalled();
  });

  it('does not start refreshing when launched in the background', () => {
    const { client, start, stop } = fakeClient();
    bindAuthRefreshToAppState(client, fakeAppState('background').appState);
    expect(start).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
