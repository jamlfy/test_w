import { InMemoryEventBus, makeEvent } from './in-memory-event-bus';
import { DomainEvent } from '../domain/events';

describe('InMemoryEventBus', () => {
  it('subscribe/publish: initial state and runs handler', async () => {
    const bus = new InMemoryEventBus();
    const handler = jest.fn().mockResolvedValue(undefined);
    const event: DomainEvent = {
      id: 'e1',
      type: 'X',
      aggregateType: 'A',
      aggregateId: '1',
      payload: {},
      occurredAt: new Date(),
    };

    bus.subscribe('X', handler);
    expect(handler).not.toHaveBeenCalled(); // initial state
    await bus.publish(event);
    expect(handler).toHaveBeenCalledWith(event);
  });

  it('publishAll: initial state and publishes all', async () => {
    const bus = new InMemoryEventBus();
    const handler = jest.fn().mockResolvedValue(undefined);
    const events: DomainEvent[] = [
      {
        id: 'e1',
        type: 'X',
        aggregateType: 'A',
        aggregateId: '1',
        payload: {},
        occurredAt: new Date(),
      },
      {
        id: 'e2',
        type: 'X',
        aggregateType: 'A',
        aggregateId: '2',
        payload: {},
        occurredAt: new Date(),
      },
    ];

    bus.subscribe('X', handler);
    expect(handler).not.toHaveBeenCalled();
    await bus.publishAll(events);
    expect(handler).toHaveBeenCalledTimes(2);
  });
});

describe('makeEvent', () => {
  it('crea evento con datos base', () => {
    const event = makeEvent('Type', 'Agg', 'id1', { ok: true });
    expect(event.type).toBe('Type');
    expect(event.aggregateType).toBe('Agg');
    expect(event.aggregateId).toBe('id1');
    expect(event.payload).toEqual({ ok: true });
    expect(event.id).toBeDefined();
  });
});
