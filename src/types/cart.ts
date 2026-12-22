import type { Product } from "./product";

export type CartItem = {
  itemId: number;
  product: Product;
  quantity: number;
};
