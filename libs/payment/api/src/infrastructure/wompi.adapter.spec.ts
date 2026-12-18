import axios from 'axios';
import { WompiAdapter } from './wompi.adapter';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('WompiAdapter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.WOMPI_PUBLIC_KEY = 'pub_test';
    process.env.WOMPI_PRIVATE_KEY = 'prv_test';
    process.env.WOMPI_INTEGRITY_SECRET = 'int_test';
    process.env.WOMPI_BASE_URL = 'https://api.test';
  });

  it('getAcceptanceToken: initial state and returns tokens', async () => {
    mockedAxios.get.mockResolvedValue({
      data: {
        data: {
          presigned_acceptance: { acceptance_token: 'acc' },
          presigned_personal_data_auth: { acceptance_token: 'per' },
        },
      },
    } as never);
    const adapter = new WompiAdapter();
    expect(mockedAxios.get).not.toHaveBeenCalled();
    const result = await adapter.getAcceptanceToken();
    expect(mockedAxios.get).toHaveBeenCalled();
    expect(result).toEqual({
      acceptanceToken: 'acc',
      personalAuthToken: 'per',
    });
  });

  it('chargeCard: initial state and creates transaction en Wompi', async () => {
    mockedAxios.post.mockResolvedValue({
      data: { data: { id: 'w1', status: 'PENDING', reference: 'ref1' } },
    } as never);
    const adapter = new WompiAdapter();
    expect(mockedAxios.post).not.toHaveBeenCalled();
    const result = await adapter.chargeCard({
      reference: 'ref1',
      amountInCents: 1000,
      currency: 'COP',
      customerEmail: 'a@a.com',
      cardToken: 'tok',
      acceptanceToken: 'acc',
    });
    expect(mockedAxios.post).toHaveBeenCalled();
    expect(result.id).toBe('w1');
  });

  it('getTransaction: initial state and gets transaction', async () => {
    mockedAxios.get.mockResolvedValue({
      data: { data: { id: 'w1', status: 'APPROVED', reference: 'ref1' } },
    } as never);
    const adapter = new WompiAdapter();
    expect(mockedAxios.get).not.toHaveBeenCalled();
    const result = await adapter.getTransaction('w1');
    expect(mockedAxios.get).toHaveBeenCalled();
    expect(result.status).toBe('APPROVED');
  });
});
