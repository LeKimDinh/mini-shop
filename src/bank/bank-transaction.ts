export interface BankTransaction {
  transactionId: string;
  direction: 'in' | 'out';
  amount: number;
  content: string;
  occurredAt: string | null;
}

export class BankTransactionError extends Error {}

export function parseBankTransaction(body: any): BankTransaction {
  const { transactionId, direction, amount, content, occurredAt } = body ?? {};
  const valid =
    typeof transactionId === 'string' && transactionId !== '' &&
    (direction === 'in' || direction === 'out') &&
    Number.isSafeInteger(amount) && amount > 0 &&
    typeof content === 'string' &&
    (occurredAt === null || (typeof occurredAt === 'string' && !Number.isNaN(Date.parse(occurredAt))));
  if (!valid) throw new BankTransactionError('Invalid bank transaction');

  return { transactionId, direction, amount, content, occurredAt };
}
