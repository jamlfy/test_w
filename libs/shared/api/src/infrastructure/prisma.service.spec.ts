import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('initial state and onModuleInit connects', async () => {
    const service = new PrismaService();
    const connect = jest
      .spyOn(service, '$connect')
      .mockResolvedValue(undefined as never);
    expect(connect).not.toHaveBeenCalled(); // initial state
    await service.onModuleInit();
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it('initial state and onModuleDestroy disconnects', async () => {
    const service = new PrismaService();
    const disconnect = jest
      .spyOn(service, '$disconnect')
      .mockResolvedValue(undefined as never);
    expect(disconnect).not.toHaveBeenCalled(); // initial state
    await service.onModuleDestroy();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
