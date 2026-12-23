export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAYMENT_FAILED"
  | "PLACED"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type OrderItemResponse = {
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
};

export type OrderResponse = {
  orderId: number;
  orderDate: string;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItemResponse[];
  userId?: number;
  customerId?: number;
  customerEmail?: string;
  customerName?: string;
};

export type PlaceOrderResponse = {
  message: string;
  order: OrderResponse;
};
