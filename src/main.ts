import { BankTransactionRepository } from './bank/bank-transaction-repository.ts';
import { PaymentService } from './bank/payment-service.ts';
import { openDatabase } from './database.ts';
import { createApp } from './http/app.ts';
import { OrderRepository } from './orders/order-repository.ts';
import { OrderService } from './orders/order-service.ts';

const db = openDatabase(process.env.DATABASE_PATH ?? 'mini-shop.db');
const orderRepository = new OrderRepository(db);
const orders = new OrderService(orderRepository);
const payments = new PaymentService(db, orderRepository, new BankTransactionRepository(db));
const bankWebhookSecret = process.env.BANK_WEBHOOK_SECRET;
if (!bankWebhookSecret) console.warn('BANK_WEBHOOK_SECRET is not set: bank notifications will be rejected');
const port = Number(process.env.PORT ?? 3000);

createApp({ orders, payments, bankWebhookSecret }).listen(port, () => console.log(`mini-shop listening on ${port}`));
