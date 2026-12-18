import { PaymentsController } from './payments.controller';
import { PaymentGateway } from '../domain/payment-gateway';

describe('PaymentsController', () => {
  it('config: initial state and returns public config', async () => {
    const gateway: PaymentGateway = {
      getAcceptanceToken: jest
        .fn()
        .mockResolvedValue({
          acceptanceToken: 'acc',
          personalAuthToken: 'per',
        }),
      chargeCard: jest.fn(),
      getTransaction: jest.fn(),
    };
    const controller = new PaymentsController(gateway);

    expect(gateway.getAcceptanceToken).not.toHaveBeenCalled(); // initial state
    const result = await controller.config();
    expect(gateway.getAcceptanceToken).toHaveBeenCalledTimes(1);
    expect(result.acceptanceToken).toBe('acc');
    expect(result.currency).toBe('COP');
    expect(result.baseFeeInCents).toBeGreaterThan(0);
  });
});
