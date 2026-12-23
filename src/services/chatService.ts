import { API_BASE_URL } from "./api";
import { getToken } from "./tokenService";

// Request sent to Spring Boot
export type ChatRequest = {
  message: string;
};

// Response received from Spring Boot
export type ChatResponse = {
  reply: string;
};

// Send a customer message to QuickCart AI
export async function sendChatMessage(
  message: string,
): Promise<ChatResponse> {
  const token = await getToken();

  if (!token) {
    throw new Error("Authentication required. Please log in.");
  }

  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
    }),
  });

  // Handle HTTP errors
  if (!response.ok) {
    const errorMessage = await response.text();

    if (response.status === 401) {
      throw new Error("Session expired. Please log in again.");
    }

    if (response.status === 403) {
      throw new Error("You are not authorized to use QuickCart AI.");
    }

    throw new Error(
      errorMessage || `Chat request failed. HTTP ${response.status}`,
    );
  }

  return (await response.json()) as ChatResponse;
}
