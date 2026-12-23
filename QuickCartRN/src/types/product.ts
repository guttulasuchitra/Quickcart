export type Product = {
  id: number;
  name: string;
  price: number;
  description: string;
  stockQuantity: number;
  imageUrl?: string | null;
  imageData?: string | null;
};
