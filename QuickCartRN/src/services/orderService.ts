import { API_BASE_URL, SessionExpiredError } from "./api";
import { getToken } from "./tokenService";

import type {
  OrderResponse,
  PlaceOrderResponse,
  OrderStatus,
} from "../types/order";

async function orderRequest<T>(
  endpoint: string,
  method: string,
  body?: object,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Authentication required. Please log in.");
  }

  const response = await fetch(`${API_BASE_URL}/orders${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new SessionExpiredError("Authentication required. Please log in again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to perform this operation.");
    }

    if (response.status === 404) {
      throw new Error("Order not found.");
    }

    if (response.status === 400) {
      throw new Error("Invalid request or order status transition.");
    }

    throw new Error(`Order operation failed. HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

// CUSTOMER: Place an order using the authenticated customer's cart
export async function placeOrder(): Promise<PlaceOrderResponse> {
  return orderRequest<PlaceOrderResponse>("", "POST");
}

// CUSTOMER: Fetch the authenticated customer's order history
export async function getOrders(): Promise<OrderResponse[]> {
  return orderRequest<OrderResponse[]>("", "GET");
}

// CUSTOMER: Fetch one order belonging to the authenticated customer
export async function getOrder(orderId: number | string): Promise<OrderResponse> {
  if (!/^[1-9]\d*$/.test(String(orderId))) throw new Error("Invalid order number.");
  return orderRequest<OrderResponse>(`/${orderId}`, "GET");
}

// ADMIN: Fetch all customer orders
export async function getAllOrders(): Promise<OrderResponse[]> {
  return orderRequest<OrderResponse[]>("/admin/all", "GET");
}

// ADMIN: Fetch any order by ID
export async function getAdminOrder(
  orderId: number,
): Promise<OrderResponse> {
  return orderRequest<OrderResponse>(`/admin/${orderId}`, "GET");
}

// ADMIN: Update order status
export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus,
): Promise<OrderResponse> {
  return orderRequest<OrderResponse>(
    `/admin/${orderId}/status`,
    "PATCH",
    { status },
  );
}
