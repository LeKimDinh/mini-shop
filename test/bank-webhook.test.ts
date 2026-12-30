import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import { BankTransactionRepository } from '../src/bank/bank-transaction-repository.ts';
import { PaymentService } from '../src/bank/payment-service.ts';
import { openDatabase } from '../src/database.ts';
import { createApp } from '../src/http/app.ts';
import { OrderRepository } from '../src/orders/order-repository.ts';
import { OrderService } from '../src/orders/order-service.ts';

const SECRET = 'test-secret';

async function startShop(t: TestContext, bankWebhookSecret: string | undefined = SECRET) {
  const db = openDatabase(':memory:');
  const repository = new OrderRepository(db);
  const orders = new OrderService(repository);
  const payments = new PaymentService(db, repository, new BankTransactionRepository(db));
  const server = createApp({ orders, payments, bankWebhookSecret });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  t.after(() => server.close());
  const url = `http://localhost:${(server.address() as AddressInfo).port}/webhooks/bank`;

  let lastId = 0;
  async function notify(fields: object, signature?: string | null): Promise<number> {
    const body = JSON.stringify({
      transactionId: `GD-${++lastId}`,
      direction: 'in',
      amount: 40_000,
      content: 'DH1',
      occurredAt: '2026-12-30T09:15:00+07:00',
      ...fields,
    });
    const signed = signature === undefined ? sign(body, SECRET) : signature;
    const headers: Record<string, string> = signed === null ? {} : { 'x-signature': signed };
    const response = await fetch(url, { method: 'POST', headers, body });
    return response.status;
  }

  const stored = () => db.prepare('SELECT * FROM bank_transactions ORDER BY rowid').all();
  return { orders, notify, stored };
}

function sign(body: string, secret: string): string {
  return createHmac('sha256', secret).update(body).digest('hex');
}

test('rejects a wrong or missing signature and stores nothing', async (t) => {
  const { orders, notify, stored } = await startShop(t);
  orders.create(100_000);

  for (const signature of [null, '', 'abc', sign('other body', SECRET)]) {
    assert.equal(await notify({}, signature), 401);
  }
  assert.equal(stored().length, 0);
  assert.equal(orders.find('DH1')?.paidAmount, 0);
});

test('rejects every notification when no secret is configured', async (t) => {
  const { notify, stored } = await startShop(t, '');

  assert.equal(await notify({}), 401);
  assert.equal(stored().length, 0);
});

test('adds up transfers and marks the order paid once the total is reached', async (t) => {
  const { orders, notify } = await startShop(t);
  orders.create(100_000);

  assert.equal(await notify({ content: 'MBVCB.7712.dh1.chuyen tien' }), 200);
  assert.equal(orders.find('DH1')?.status, 'pending');
  assert.equal(await notify({ amount: 60_000 }), 200);

  const order = orders.find('DH1');
  assert.equal(order?.paidAmount, 100_000);
  assert.equal(order?.status, 'paid');
});

test('counts a resent notification once', async (t) => {
  const { orders, notify, stored } = await startShop(t);
  orders.create(100_000);

  assert.equal(await notify({ transactionId: 'GD-A' }), 200);
  assert.equal(await notify({ transactionId: 'GD-A' }), 200);

  assert.equal(orders.find('DH1')?.paidAmount, 40_000);
  assert.equal(stored().length, 1);
});

test('keeps the status of a cancelled or paid order when more money arrives', async (t) => {
  const { orders, notify } = await startShop(t);
  orders.create(100_000);
  orders.create(30_000);
  orders.cancel('DH1');

  await notify({ amount: 100_000 });
  await notify({ content: 'DH2' });
  await notify({ content: 'DH2' });

  assert.equal(orders.find('DH1')?.status, 'cancelled');
  assert.equal(orders.find('DH2')?.status, 'paid');
});

test('stores unmatched and outgoing transactions without paying any order', async (t) => {
  const { orders, notify, stored } = await startShop(t);
  orders.create(100_000);

  assert.equal(await notify({ content: 'tien hang' }), 200);
  assert.equal(await notify({ content: 'DH99' }), 200);
  assert.equal(await notify({ direction: 'out' }), 200);

  assert.deepEqual(stored().map((row) => row.order_code), [null, null, null]);
  assert.equal(orders.find('DH1')?.paidAmount, 0);
});

test('rejects a signed body with invalid fields', async (t) => {
  const { notify, stored } = await startShop(t);

  for (const fields of [{ amount: -1 }, { amount: '40000' }, { direction: 'x' }, { transactionId: '' }]) {
    assert.equal(await notify(fields), 400);
  }
  assert.equal(stored().length, 0);
});
