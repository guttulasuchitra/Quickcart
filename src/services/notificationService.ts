import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";

// Configure how notifications behave when QuickCart is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Register device and obtain Expo Push Token.
export async function registerForPushNotifications(): Promise<string> {
  try {
    // Android requires a notification channel before requesting permission.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "QuickCart Notifications",
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#208AEF",
      });
    }

    // Check existing notification permission.
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    // Request permission if not already granted.
    if (existingStatus !== "granted") {
      const { status } =
        await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      throw new Error("Notification permission was not granted.");
    }

    // Read EAS project ID.
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      throw new Error("Expo EAS Project ID not found.");
    }

    // Obtain Expo Push Token.
    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    console.log("QuickCart Expo Push Token:", token);

    return token;
  } catch (error) {
    console.log("Push notification registration error:", error);
    throw error;
  }
}
