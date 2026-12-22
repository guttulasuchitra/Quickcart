import type { Product } from "../types/product";
import { API_BASE_URL, SessionExpiredError } from "./api";
import { getToken } from "./tokenService";

// Fields required when creating or updating a product
export type ProductRequest = {
  name: string;
  price: number;
  description: string;
  stockQuantity: number;
  imageUrl?: string | null;
};

// Common authenticated API request
async function productRequest<T>(
  endpoint: string,
  method: string,
  body?: ProductRequest,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Authentication required. Please log in.");
  }

  const response = await fetch(`${API_BASE_URL}/products${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const errorMessage = await response.text();

    if (response.status === 401) {
      throw new SessionExpiredError("Session expired. Please log in again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to manage products.");
    }

    if (response.status === 404) {
      throw new Error("Product not found.");
    }

    if (response.status === 409) {
      throw new Error("This product is referenced by an order or cart and cannot be deleted.");
    }

    throw new Error(
      errorMessage || `Product operation failed. HTTP ${response.status}`,
    );
  }

  // DELETE returns HTTP 204 with no response body
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// READ ALL PRODUCTS
export async function getProducts(): Promise<Product[]> {
  const products = await productRequest<Product[]>("", "GET");
  if (!Array.isArray(products)) throw new Error("Invalid product catalogue response.");
  return products;
}

// READ PRODUCT BY ID
export async function getProductById(id: number): Promise<Product> {
  return productRequest<Product>(`/${id}`, "GET");
}

// ADD PRODUCT
export async function addProduct(
  product: ProductRequest,
): Promise<Product> {
  return productRequest<Product>("", "POST", product);
}

// UPDATE PRODUCT
export async function updateProduct(
  id: number,
  product: ProductRequest,
): Promise<Product> {
  return productRequest<Product>(`/${id}`, "PUT", product);
}

// DELETE PRODUCT
export async function deleteProduct(id: number): Promise<void> {
  return productRequest<void>(`/${id}`, "DELETE");
}
