import type { DatabaseSync } from 'node:sqlite';
import type { BankTransaction } from './bank-transaction.ts';

export class BankTransactionRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  /** Returns false when this transaction id is already stored. */
  insert(transaction: BankTransaction, orderCode: string | null, receivedAt: string): boolean {
    const { transactionId, direction, amount, content, occurredAt } = transaction;
    const { changes } = this.db
      .prepare(
        `INSERT INTO bank_transactions
           (transaction_id, direction, amount, content, occurred_at, order_code, received_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (transaction_id) DO NOTHING`,
      )
      .run(transactionId, direction, amount, content, occurredAt, orderCode, receivedAt);
    return changes === 1;
  }
}
