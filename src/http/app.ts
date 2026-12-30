import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { BankTransactionError, parseBankTransaction } from '../bank/bank-transaction.ts';
import type { PaymentService } from '../bank/payment-service.ts';
import { isValidSignature } from '../bank/signature.ts';
import { OrderError, type OrderService } from '../orders/order-service.ts';

export interface AppDependencies {
  orders: OrderService;
  payments: PaymentService;
  bankWebhookSecret: string | undefined;
}

export function createApp({ orders, payments, bankWebhookSecret }: AppDependencies): Server {
  return createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');

      if (req.method === 'POST' && pathname === '/orders') {
        const { totalAmount } = await readJson(req);
        return sendJson(res, 201, orders.create(totalAmount));
      }

      const cancelMatch = /^\/orders\/([^/]+)\/cancel$/.exec(pathname);
      if (req.method === 'POST' && cancelMatch) {
        return sendJson(res, 200, orders.cancel(cancelMatch[1]));
      }

      const orderMatch = /^\/orders\/([^/]+)$/.exec(pathname);
      if (req.method === 'GET' && orderMatch) {
        const order = orders.find(orderMatch[1]);
        return order ? sendJson(res, 200, order) : sendJson(res, 404, { error: 'Order not found' });
      }

      if (req.method === 'POST' && pathname === '/webhooks/bank') {
        const body = await readBody(req);
        if (!isValidSignature(body, req.headers['x-signature'], bankWebhookSecret)) {
          return sendJson(res, 401, { error: 'Invalid signature' });
        }
        payments.record(parseBankTransaction(JSON.parse(body.toString('utf8'))));
        return sendJson(res, 200, { received: true });
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (error) {
      if (
        error instanceof OrderError ||
        error instanceof BankTransactionError ||
        error instanceof SyntaxError
      ) {
        return sendJson(res, 400, { error: error.message });
      }
      console.error(error);
      sendJson(res, 500, { error: 'Internal error' });
    }
  });
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function readJson(req: IncomingMessage): Promise<any> {
  return JSON.parse((await readBody(req)).toString('utf8'));
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}
