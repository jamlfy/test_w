import { useAppSelector } from '../store/store';

export function useBootstrapAuth() {
  return useAppSelector((s) => s.auth);
}
