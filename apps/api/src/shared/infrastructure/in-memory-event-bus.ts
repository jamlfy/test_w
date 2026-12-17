import { randomUUID } from 'crypto';
import { DomainEvent, EventBus } from '../domain/events';

type Handler = (event: DomainEvent) => Promise<void>;

export class InMemoryEventBus implements EventBus {
  private handlers = new Map<string, Handler[]>();

  subscribe(type: string, handler: Handler): void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
  }

  async publish(event: DomainEvent): Promise<void> {
    const handlers = this.handlers.get(event.type) ?? [];
    for (const handler of handlers) {
      await handler(event);
    }
  }

  async publishAll(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.publish(event);
    }
  }
}

export const makeEvent = <T>(
  type: string,
  aggregateType: string,
  aggregateId: string,
  payload: T,
): DomainEvent<T> => ({
  id: randomUUID(),
  type,
  aggregateType,
  aggregateId,
  payload,
  occurredAt: new Date(),
});
