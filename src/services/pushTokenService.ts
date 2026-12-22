import { Platform } from "react-native";
import { API_BASE_URL } from "./api";
import { registerForPushNotifications } from "./notificationService";
import { getToken } from "./tokenService";

export type PushTokenRegistrationResponse = {
  id?: number;
  expoPushToken?: string;
  devicePlatform?: string;
  active?: boolean;
};

export async function registerDevicePushToken(): Promise<string | null> {
  if (Platform.OS !== "android" && Platform.OS !== "ios") {
    return null;
  }

  const jwt = await getToken();
  if (!jwt) {
    throw new Error("Cannot register push token without an active session.");
  }

  const expoPushToken = await registerForPushNotifications();
  const devicePlatform = Platform.OS === "ios" ? "IOS" : "ANDROID";

  const response = await fetch(`${API_BASE_URL}/customers/me/push-tokens`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      expoPushToken,
      devicePlatform,
    }),
  });

  if (!response.ok) {
    const errorMessage = await response.text();
    throw new Error(
      errorMessage || `Push token registration failed with HTTP ${response.status}`,
    );
  }

  console.log("[NOTIFICATION] Push token registered with backend:", devicePlatform);
  return expoPushToken;
}
