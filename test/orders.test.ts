import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDatabase } from '../src/database.ts';
import { OrderRepository } from '../src/orders/order-repository.ts';
import { OrderError, OrderService } from '../src/orders/order-service.ts';

function createService(): OrderService {
  return new OrderService(new OrderRepository(openDatabase(':memory:')));
}

test('creates a pending order with an increasing code', () => {
  const orders = createService();
  assert.equal(orders.create(100_000).code, 'DH1');

  const second = orders.create(250_000);
  assert.equal(second.code, 'DH2');
  assert.equal(second.status, 'pending');
  assert.equal(second.paidAmount, 0);
});

test('rejects an amount that is not a positive integer', () => {
  const orders = createService();
  for (const amount of [0, -1, 1.5, NaN]) {
    assert.throws(() => orders.create(amount), OrderError);
  }
});

test('cancels a pending order only once', () => {
  const orders = createService();
  const { code } = orders.create(100_000);

  assert.equal(orders.cancel(code).status, 'cancelled');
  assert.equal(orders.find(code)?.status, 'cancelled');
  assert.throws(() => orders.cancel(code), OrderError);
});
