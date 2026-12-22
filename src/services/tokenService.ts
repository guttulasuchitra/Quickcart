import * as SecureStore from "./sessionStorage";

import type { AuthResponse } from "../types/auth";

export type UserProfile = Pick<AuthResponse, "userId" | "name" | "email" | "role">;
const USER_KEY = "quickcart_user";
const TOKEN_KEY = "quickcart_auth_token";

// Save JWT securely
export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Retrieve JWT
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

// Remove JWT during logout
export async function removeToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveUser({ userId, name, email, role }: UserProfile) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify({ userId, name, email, role }));
}

export async function getUser(): Promise<UserProfile | null> {
  const data = await SecureStore.getItemAsync(USER_KEY);
  return data ? JSON.parse(data) : null;
}

export async function removeUser() {
  await SecureStore.deleteItemAsync(USER_KEY);
}

export async function removeSession() {
  await Promise.all([removeToken(), removeUser()]);
}
