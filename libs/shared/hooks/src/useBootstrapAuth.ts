import { useEffect } from 'react';
import { login } from './api';
import { setAuth, useAppDispatch, useAppSelector } from './store';

export function useBootstrapAuth() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (!auth.token) {
      login('demo@store.test', 'password123')
        .then((res) => dispatch(setAuth({ token: res.accessToken, user: res.user })))
        .catch(() => undefined);
    }
  }, [auth.token, dispatch]);

  return auth;
}
