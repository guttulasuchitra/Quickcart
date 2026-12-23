const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || "http://127.0.0.1:8081/api";

export { API_BASE_URL };

export class SessionExpiredError extends Error {}
