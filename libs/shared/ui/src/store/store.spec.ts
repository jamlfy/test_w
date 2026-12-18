describe('store auth', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetModules();
  });

  it('returns default state when there is no auth in localStorage', async () => {
    const { loadAuth } = await import('./store');

    expect(loadAuth()).toEqual({ token: null, user: null });
  });

  it('returns parsed auth state when localStorage contains valid auth', async () => {
    const auth = {
      token: 'jwt-token',
      user: {
        id: 'u1',
        name: 'Jane',
        email: 'jane@mail.com',
        customerId: 'c1',
      },
    };
    localStorage.setItem('auth', JSON.stringify(auth));

    const { loadAuth } = await import('./store');

    expect(loadAuth()).toEqual(auth);
  });

  it('returns default state when localStorage contains invalid JSON', async () => {
    localStorage.setItem('auth', '{invalid-json');

    const { loadAuth } = await import('./store');

    expect(loadAuth()).toEqual({ token: null, user: null });
  });

  it('setAuth stores token/user in state and localStorage', async () => {
    const { store, setAuth } = await import('./store');
    const auth = {
      token: 'jwt-token',
      user: {
        id: 'u1',
        name: 'Jane',
        email: 'jane@mail.com',
        customerId: 'c1',
      },
    };

    store.dispatch(setAuth(auth));

    expect(store.getState().auth).toEqual(auth);
    expect(JSON.parse(localStorage.getItem('auth') as string)).toEqual(auth);
  });

  it('logout clears token/user from state and localStorage', async () => {
    const { store, setAuth, logout } = await import('./store');
    const auth = {
      token: 'jwt-token',
      user: {
        id: 'u1',
        name: 'Jane',
        email: 'jane@mail.com',
        customerId: 'c1',
      },
    };

    store.dispatch(setAuth(auth));
    store.dispatch(logout());

    expect(store.getState().auth).toEqual({ token: null, user: null });
    expect(localStorage.getItem('auth')).toBeNull();
  });
});
