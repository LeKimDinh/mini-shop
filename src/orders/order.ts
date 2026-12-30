export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface Order {
  code: string;
  status: OrderStatus;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
}

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: [],
  cancelled: [],
};

export function canChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT_STATUSES[from].includes(to);
}
