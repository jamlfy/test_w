import { AppService } from './app.service';

describe('AppService', () => {
  it('health: initial state and returns ok', () => {
    const service = new AppService();
    const result = service.health();
    expect(result.ok).toBe(true);
    expect(result.service).toBe('api');
  });
});
