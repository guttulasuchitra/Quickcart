export type CartItemResponse = {
  itemId: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
};

export type CartResponse = {
  cartId: number;
  items: CartItemResponse[];
  totalAmount: number;
  totalItems: number;
};

export type AddCartItemRequest = {
  productId: number;
  quantity: number;
};

export type UpdateCartItemRequest = {
  quantity: number;
};
