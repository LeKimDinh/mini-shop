import { openDatabase } from './database.ts';
import { createApp } from './http/app.ts';
import { OrderRepository } from './orders/order-repository.ts';
import { OrderService } from './orders/order-service.ts';

const db = openDatabase(process.env.DATABASE_PATH ?? 'mini-shop.db');
const orders = new OrderService(new OrderRepository(db));
const port = Number(process.env.PORT ?? 3000);

createApp({ orders }).listen(port, () => console.log(`mini-shop listening on ${port}`));
