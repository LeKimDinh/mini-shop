import type { DatabaseSync } from 'node:sqlite';
import type { Order, OrderStatus } from './order.ts';

interface OrderRow {
  id: number;
  status: OrderStatus;
  total_amount: number;
  paid_amount: number;
  created_at: string;
}

const CODE_PATTERN = /^DH([1-9]\d*)$/;

export class OrderRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  insert(totalAmount: number, createdAt: string): Order {
    const { lastInsertRowid } = this.db
      .prepare('INSERT INTO orders (total_amount, created_at) VALUES (?, ?)')
      .run(totalAmount, createdAt);
    return this.findByCode(`DH${lastInsertRowid}`)!;
  }

  findByCode(code: string): Order | null {
    const match = CODE_PATTERN.exec(code);
    if (!match) return null;

    const row = this.db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(Number(match[1])) as OrderRow | undefined;
    return row ? toOrder(row) : null;
  }

  /** Saves the fields that can change after an order is created. */
  update(order: Order): void {
    this.db
      .prepare('UPDATE orders SET status = ?, paid_amount = ? WHERE id = ?')
      .run(order.status, order.paidAmount, Number(order.code.slice(2)));
  }
}

function toOrder(row: OrderRow): Order {
  return {
    code: `DH${row.id}`,
    status: row.status,
    totalAmount: row.total_amount,
    paidAmount: row.paid_amount,
    createdAt: row.created_at,
  };
}
