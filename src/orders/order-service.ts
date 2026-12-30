import { canChangeStatus, type Order } from './order.ts';
import type { OrderRepository } from './order-repository.ts';

export class OrderError extends Error {}

export class OrderService {
  private readonly orders: OrderRepository;

  constructor(orders: OrderRepository) {
    this.orders = orders;
  }

  create(totalAmount: number): Order {
    if (!Number.isSafeInteger(totalAmount) || totalAmount <= 0) {
      throw new OrderError('totalAmount must be a positive integer');
    }
    return this.orders.insert(totalAmount, new Date().toISOString());
  }

  find(code: string): Order | null {
    return this.orders.findByCode(code);
  }

  cancel(code: string): Order {
    const order = this.orders.findByCode(code);
    if (!order) throw new OrderError(`Order ${code} not found`);
    if (!canChangeStatus(order.status, 'cancelled')) {
      throw new OrderError(`Order ${code} is already ${order.status}`);
    }
    const cancelled: Order = { ...order, status: 'cancelled' };
    this.orders.update(cancelled);
    return cancelled;
  }
}
