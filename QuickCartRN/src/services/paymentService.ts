import { API_BASE_URL } from "./api";
import { getToken } from "./tokenService";

export type PaymentOrderResponse = {
  orderId: number;
  paymentId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number; // Paise, not rupees
  currency: string;
  attemptNumber: number;
};

export type VerifyPaymentRequest = {
  paymentId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
};

export type PaymentVerificationResponse = {
  orderId: number;
  paymentId: number;
  paymentStatus: string;
  orderStatus: string;
  message: string;
};

async function paymentRequest<T>(
  endpoint: string,
  method: string,
  body?: object,
): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const response = await fetch(`${API_BASE_URL}/payments${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    let message = `Payment operation failed. HTTP ${response.status}`;

    try {
      const errorBody = await response.json();
      message = errorBody.message ?? errorBody.error ?? message;
    } catch {
      // Keep the HTTP error message if the response is not JSON.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

export async function createPaymentOrder(
  orderId: number,
): Promise<PaymentOrderResponse> {
  return paymentRequest<PaymentOrderResponse>(
    `/orders/${orderId}`,
    "POST",
  );
}

export async function verifyPayment(
  request: VerifyPaymentRequest,
): Promise<PaymentVerificationResponse> {
  return paymentRequest<PaymentVerificationResponse>(
    "/verify",
    "POST",
    request,
  );
}
