describe('store/auth', () => {
  const originalLocalStorage = global.localStorage;

  beforeEach(() => {
    jest.resetModules();
    const storage = new Map<string, string>();
    (global as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => (storage.has(k) ? storage.get(k)! : null),
      setItem: (k: string, v: string) => { storage.set(k, v); },
      removeItem: (k: string) => { storage.delete(k); },
      clear: () => storage.clear(),
      key: () => null,
      length: 0,
    } as Storage;
  });

  afterEach(() => {
    (global as unknown as { localStorage: Storage }).localStorage = originalLocalStorage;
  });

  it('initial state loads auth from localStorage (try success)', async () => {
    localStorage.setItem('auth', JSON.stringify({ token: 't1', user: { id: 'u1', name: 'A', email: 'a@a.com', customerId: 'c1' } }));
    const mod = await import('./store');
    expect(mod.store.getState().auth.token).toBe('t1');
    expect(mod.store.getState().auth.user?.email).toBe('a@a.com');
  });

  it('initial state falls back when localStorage is invalid (catch)', async () => {
    localStorage.setItem('auth', '{bad json');
    const mod = await import('./store');
    expect(mod.store.getState().auth).toEqual({ token: null, user: null });
  });

  it('setAuth sets state and persists to localStorage', async () => {
    const mod = await import('./store');
    expect(mod.store.getState().auth.token).toBeNull(); // initial state
    mod.store.dispatch(mod.setAuth({ token: 't2', user: { id: 'u2', name: 'B', email: 'b@b.com', customerId: 'c2' } }));
    expect(mod.store.getState().auth.token).toBe('t2');
    expect(localStorage.getItem('auth')).toContain('t2');
  });

  it('logout clears state and removes localStorage', async () => {
    localStorage.setItem('auth', JSON.stringify({ token: 't1', user: { id: 'u1', name: 'A', email: 'a@a.com', customerId: 'c1' } }));
    const mod = await import('./store');
    expect(mod.store.getState().auth.token).toBe('t1'); // initial state
    mod.store.dispatch(mod.logout());
    expect(mod.store.getState().auth).toEqual({ token: null, user: null });
    expect(localStorage.getItem('auth')).toBeNull();
  });
});
