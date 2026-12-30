import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    status       TEXT    NOT NULL DEFAULT 'pending',
    total_amount INTEGER NOT NULL,
    paid_amount  INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT    NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bank_transactions (
    transaction_id TEXT    PRIMARY KEY,
    direction      TEXT    NOT NULL,
    amount         INTEGER NOT NULL,
    content        TEXT    NOT NULL,
    occurred_at    TEXT,
    order_code     TEXT,
    received_at    TEXT    NOT NULL
  );
`;

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  return db;
}

/** Runs `work` in one transaction. Rolls back when `work` throws. */
export function withTransaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
