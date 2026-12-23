import { API_BASE_URL, SessionExpiredError } from "./api";
import { getToken, type UserProfile } from "./tokenService";

export type CustomerProfile = UserProfile & { phoneNumber: string | null };

async function request<T>(path: string, body?: object): Promise<T> {
  const token = await getToken();
  if (!token) throw new SessionExpiredError("Please sign in again.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API_BASE_URL + "/me" + path, {
      method: body ? "PUT" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (response.status === 401 || response.status === 403)
      throw new SessionExpiredError("Please sign in again.");
    if (!response.ok) throw new Error("Could not complete the request. Please retry.");
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export const getCustomerProfile = () => request<CustomerProfile>("");
export const updateCustomerProfile = (changes: {name: string; phoneNumber: string}) =>
  request<CustomerProfile>("", changes);
export const getAddresses = () => request<{addresses: string[]}>("/addresses");
export const saveAddresses = (addresses: string[]) =>
  request<{addresses: string[]}>("/addresses", { addresses });
