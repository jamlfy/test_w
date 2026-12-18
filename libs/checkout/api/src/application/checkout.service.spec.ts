import { CheckoutService } from './checkout.service';

describe('CheckoutService', () => {
  const product = {
    id: 'p1',
    name: 'P',
    description: 'D',
    priceInCents: 1000,
    currency: 'COP',
    stock: 5,
    imageUrl: null,
  };
  const tx = {
    id: 't1',
    reference: 'ref1',
    productId: 'p1',
    customerId: 'c1',
    quantity: 1,
    productAmountInCents: 1000,
    baseFeeInCents: 500000,
    deliveryFeeInCents: 900000,
    totalInCents: 1401000,
    status: 'PENDING',
    wompiTransactionId: null,
    wompiStatus: null,
    paymentBrand: null,
    paymentLast4: null,
    idempotencyKey: 'k1',
    errorMessage: null,
    createdAt: new Date(),
  };

  function make() {
    const txRepo = {
      findById: jest.fn(),
      findByIdempotencyKey: jest.fn(),
      findByReference: jest.fn(),
      createPending: jest.fn(),
      updateResult: jest.fn(),
    };
    const productRepo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      reserveStockAtomic: jest.fn(),
      releaseStockAtomic: jest.fn(),
    };
    const deliveryRepo = {
      createPending: jest.fn(),
      assignByTransaction: jest.fn(),
      cancelByTransaction: jest.fn(),
      findById: jest.fn(),
      findByTransaction: jest.fn(),
    };
    const paymentGateway = {
      getAcceptanceToken: jest.fn(),
      chargeCard: jest.fn(),
      getTransaction: jest.fn(),
    };
    const eventBus = {
      publish: jest.fn(),
      publishAll: jest.fn(),
      subscribe: jest.fn(),
    };
    const authRepo = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      createUser: jest.fn(),
    };
    const service = new CheckoutService(
      txRepo as never,
      productRepo as never,
      deliveryRepo as never,
      paymentGateway as never,
      eventBus as never,
      authRepo as never,
    );
    return {
      service,
      txRepo,
      productRepo,
      deliveryRepo,
      paymentGateway,
      eventBus,
      authRepo,
    };
  }

  const baseInput = {
    productId: 'p1',
    quantity: 1,
    idempotencyKey: 'k1',
    customerId: 'c1',
    customerEmail: 'a@a.com',
    customerName: 'A',
    customerPhone: '1',
    delivery: { addressLine: 'Calle 1', city: 'Bogota' },
  };

  describe('createPending', () => {
    it('missing required fields', async () => {
      const { service } = make();
      const r = await service.createPending({ ...baseInput, productId: '' });
      expect(r.isErr()).toBe(true);
    });
    it('quantity < 1', async () => {
      const { service } = make();
      const r = await service.createPending({ ...baseInput, quantity: 0 });
      expect(r.isErr()).toBe(true);
    });
    it('missing delivery', async () => {
      const { service } = make();
      const r = await service.createPending({
        ...baseInput,
        delivery: { addressLine: '', city: '' },
      });
      expect(r.isErr()).toBe(true);
    });
    it('idempotency already exists -> returns existing', async () => {
      const { service, txRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(tx);
      const r = await service.createPending(baseInput);
      expect(r.isOk()).toBe(true);
      expect(r._unsafeUnwrap().id).toBe('t1');
    });
    it('product not found', async () => {
      const { service, txRepo, productRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(null);
      const r = await service.createPending(baseInput);
      expect(r.isErr()).toBe(true);
    });
    it('out of stock', async () => {
      const { service, txRepo, productRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      productRepo.reserveStockAtomic.mockResolvedValue(false);
      const r = await service.createPending(baseInput);
      expect(r.isErr()).toBe(true);
    });
    it('success creates pending', async () => {
      const { service, txRepo, productRepo, deliveryRepo, eventBus } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockResolvedValue(tx);
      deliveryRepo.createPending.mockResolvedValue({});
      const r = await service.createPending(baseInput);
      expect(r.isOk()).toBe(true);
      expect(eventBus.publish).toHaveBeenCalled();
    });
    it('catch P2002 and existing again -> returns existing', async () => {
      const { service, txRepo, productRepo } = make();
      txRepo.findByIdempotencyKey
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(tx);
      productRepo.findById.mockResolvedValue(product);
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockRejectedValue({ code: 'P2002' });
      const r = await service.createPending(baseInput);
      expect(r.isOk()).toBe(true);
      expect(productRepo.releaseStockAtomic).toHaveBeenCalled();
    });
    it('catch P2002 but no existing again -> validation error', async () => {
      const { service, txRepo, productRepo } = make();
      txRepo.findByIdempotencyKey
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      productRepo.findById.mockResolvedValue(product);
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockRejectedValue({ code: 'P2002' });
      const r = await service.createPending(baseInput);
      expect(r.isErr()).toBe(true);
    });
  });

  describe('processPayment', () => {
    const payInput = {
      transactionId: 't1',
      customerId: 'c1',
      customerEmail: 'a@a.com',
      cardToken: 'tok',
      acceptanceToken: 'acc',
    };

    it('missing tokens', async () => {
      const { service } = make();
      const r = await service.processPayment({ ...payInput, cardToken: '' });
      expect(r.isErr()).toBe(true);
    });
    it('tx not found', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue(null);
      const r = await service.processPayment(payInput);
      expect(r.isErr()).toBe(true);
    });
    it('tx does not belong to customer', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue({ ...tx, customerId: 'other' });
      const r = await service.processPayment(payInput);
      expect(r.isErr()).toBe(true);
    });
    it('tx already APPROVED', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue({ ...tx, status: 'APPROVED' });
      const r = await service.processPayment(payInput);
      expect(r.isOk()).toBe(true);
    });
    it('tx already DECLINED/VOIDED', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue({ ...tx, status: 'DECLINED' });
      const r = await service.processPayment(payInput);
      expect(r.isErr()).toBe(true);
    });
    it('gateway returns PENDING then APPROVED (poll)', async () => {
      jest.useFakeTimers();
      const { service, txRepo, paymentGateway, deliveryRepo } = make();
      txRepo.findById.mockResolvedValue(tx);
      paymentGateway.chargeCard.mockResolvedValue({
        id: 'w1',
        status: 'PENDING',
        reference: 'ref1',
      });
      paymentGateway.getTransaction
        .mockResolvedValueOnce({
          id: 'w1',
          status: 'PENDING',
          reference: 'ref1',
        })
        .mockResolvedValueOnce({
          id: 'w1',
          status: 'APPROVED',
          reference: 'ref1',
        });
      txRepo.updateResult.mockResolvedValue({ ...tx, status: 'APPROVED' });

      const promise = service.processPayment(payInput);
      await jest.advanceTimersByTimeAsync(1500);
      const r = await promise;

      expect(r.isOk()).toBe(true);
      expect(paymentGateway.getTransaction).toHaveBeenCalledTimes(2);
      expect(deliveryRepo.assignByTransaction).toHaveBeenCalledWith('t1');
      jest.useRealTimers();
    });
    it('gateway returns APPROVED', async () => {
      const { service, txRepo, paymentGateway, deliveryRepo } = make();
      txRepo.findById.mockResolvedValue(tx);
      paymentGateway.chargeCard.mockResolvedValue({
        id: 'w1',
        status: 'APPROVED',
        reference: 'ref1',
      });
      txRepo.updateResult.mockResolvedValue({ ...tx, status: 'APPROVED' });
      const r = await service.processPayment(payInput);
      expect(r.isOk()).toBe(true);
      expect(deliveryRepo.assignByTransaction).toHaveBeenCalled();
    });
    it('gateway returns DECLINED', async () => {
      const { service, txRepo, paymentGateway, productRepo, deliveryRepo } =
        make();
      txRepo.findById.mockResolvedValue(tx);
      paymentGateway.chargeCard.mockResolvedValue({
        id: 'w1',
        status: 'DECLINED',
        reference: 'ref1',
      });
      txRepo.updateResult.mockResolvedValue({ ...tx, status: 'DECLINED' });
      const r = await service.processPayment(payInput);
      expect(r.isOk()).toBe(true);
      expect(productRepo.releaseStockAtomic).toHaveBeenCalled();
      expect(deliveryRepo.cancelByTransaction).toHaveBeenCalled();
    });
    it('gateway throws error', async () => {
      const { service, txRepo, paymentGateway, productRepo } = make();
      txRepo.findById.mockResolvedValue(tx);
      paymentGateway.chargeCard.mockRejectedValue(new Error('boom'));
      txRepo.updateResult.mockResolvedValue({ ...tx, status: 'ERROR' });
      const r = await service.processPayment(payInput);
      expect(r.isOk()).toBe(true);
      expect(productRepo.releaseStockAtomic).toHaveBeenCalled();
    });
  });

  describe('createPending guest user resolution', () => {
    it('reuses existing user by email (normalizes email)', async () => {
      const { service, txRepo, productRepo, deliveryRepo, authRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      authRepo.findByEmail.mockResolvedValue({
        id: 'u1',
        customerId: 'c-found',
        passwordHash: 'h',
        email: 'a@a.com',
        name: 'A',
        role: 'CUSTOMER',
      });
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockResolvedValue({ ...tx, customerId: 'c-found' });
      deliveryRepo.createPending.mockResolvedValue({});

      const r = await service.createPending({
        ...baseInput,
        customerId: '',
        customerEmail: 'A@A.COM',
      });

      expect(r.isOk()).toBe(true);
      expect(authRepo.findByEmail).toHaveBeenCalledWith('a@a.com');
      expect(authRepo.createUser).not.toHaveBeenCalled();
      expect(txRepo.createPending).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'c-found', customerEmail: 'a@a.com' }),
      );
    });

    it('creates user when email not found (falls back to user id when no customerId)', async () => {
      const { service, txRepo, productRepo, deliveryRepo, authRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      authRepo.findByEmail.mockResolvedValue(null);
      authRepo.createUser.mockResolvedValue({
        id: 'u2',
        customerId: null,
        passwordHash: 'h',
        email: 'new@a.com',
        name: 'New',
        role: 'CUSTOMER',
      });
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockResolvedValue({ ...tx, customerId: 'u2' });
      deliveryRepo.createPending.mockResolvedValue({});

      const r = await service.createPending({
        ...baseInput,
        customerId: '',
        customerEmail: 'new@a.com',
      });

      expect(r.isOk()).toBe(true);
      expect(authRepo.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new@a.com',
          role: 'CUSTOMER',
          name: 'A',
        }),
      );
      expect(txRepo.createPending).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'u2' }),
      );
    });
  });

  describe('createPending guest user resolution', () => {
    it('reuses existing user by email (normalizes email)', async () => {
      const { service, txRepo, productRepo, deliveryRepo, authRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      authRepo.findByEmail.mockResolvedValue({
        id: 'u1',
        customerId: 'c-found',
        passwordHash: 'h',
        email: 'a@a.com',
        name: 'A',
        role: 'CUSTOMER',
      });
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockResolvedValue({ ...tx, customerId: 'c-found' });
      deliveryRepo.createPending.mockResolvedValue({});

      const r = await service.createPending({
        ...baseInput,
        customerId: '',
        customerEmail: 'A@A.COM',
      });

      expect(r.isOk()).toBe(true);
      expect(authRepo.findByEmail).toHaveBeenCalledWith('a@a.com');
      expect(authRepo.createUser).not.toHaveBeenCalled();
      expect(txRepo.createPending).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'c-found', customerEmail: 'a@a.com' }),
      );
    });

    it('creates user when email not found (falls back to user id when no customerId)', async () => {
      const { service, txRepo, productRepo, deliveryRepo, authRepo } = make();
      txRepo.findByIdempotencyKey.mockResolvedValue(null);
      productRepo.findById.mockResolvedValue(product);
      authRepo.findByEmail.mockResolvedValue(null);
      authRepo.createUser.mockResolvedValue({
        id: 'u2',
        customerId: null,
        passwordHash: 'h',
        email: 'new@a.com',
        name: 'New',
        role: 'CUSTOMER',
      });
      productRepo.reserveStockAtomic.mockResolvedValue(true);
      txRepo.createPending.mockResolvedValue({ ...tx, customerId: 'u2' });
      deliveryRepo.createPending.mockResolvedValue({});

      const r = await service.createPending({
        ...baseInput,
        customerId: '',
        customerEmail: 'new@a.com',
      });

      expect(r.isOk()).toBe(true);
      expect(authRepo.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'new@a.com',
          role: 'CUSTOMER',
          name: 'A',
        }),
      );
      expect(txRepo.createPending).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: 'u2' }),
      );
    });
  });

  describe('getById', () => {
    it('tx not found', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue(null);
      const r = await service.getById('t1', {
        id: 'u1',
        role: 'CUSTOMER',
        customerId: 'c1',
      });
      expect(r.isErr()).toBe(true);
    });
    it('not owner or admin', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue(tx);
      const r = await service.getById('t1', {
        id: 'u2',
        role: 'CUSTOMER',
        customerId: 'c2',
      });
      expect(r.isErr()).toBe(true);
    });
    it('success returns tx', async () => {
      const { service, txRepo } = make();
      txRepo.findById.mockResolvedValue(tx);
      const r = await service.getById('t1', {
        id: 'u1',
        role: 'CUSTOMER',
        customerId: 'c1',
      });
      expect(r.isOk()).toBe(true);
    });
  });
});
