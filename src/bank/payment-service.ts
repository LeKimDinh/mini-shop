import type { DatabaseSync } from 'node:sqlite';
import { withTransaction } from '../database.ts';
import type { Order } from '../orders/order.ts';
import type { OrderRepository } from '../orders/order-repository.ts';
import type { BankTransaction } from './bank-transaction.ts';
import type { BankTransactionRepository } from './bank-transaction-repository.ts';

const SHORTFALL_TOLERANCE = 2_000;

export class PaymentService {
  private readonly db: DatabaseSync;
  private readonly orders: OrderRepository;
  private readonly transactions: BankTransactionRepository;

  constructor(db: DatabaseSync, orders: OrderRepository, transactions: BankTransactionRepository) {
    this.db = db;
    this.orders = orders;
    this.transactions = transactions;
  }

  record(transaction: BankTransaction): void {
    withTransaction(this.db, () => {
      // Outgoing money is kept for reconciliation but never pays an order.
      const order = transaction.direction === 'in' ? this.findOrder(transaction.content) : null;
      const isNew = this.transactions.insert(transaction, order?.code ?? null, new Date().toISOString());
      // The gateway may resend a notification, so money is added only once.
      if (!isNew || !order) return;
      // Paid and cancelled orders are final.
      if (order.status !== 'pending') return;

      const paidAmount = order.paidAmount + transaction.amount;
      const isSettled = paidAmount + SHORTFALL_TOLERANCE >= order.totalAmount;
      this.orders.update({ ...order, paidAmount, status: isSettled ? 'paid' : 'pending' });
    });
  }

  private findOrder(content: string): Order | null {
    // Banks change letter case and may glue text around the code.
    for (const [, id] of content.matchAll(/DH(\d+)/gi)) {
      const order = this.orders.findByCode(`DH${id}`);
      if (order) return order;
    }
    return null;
  }
}
