import { Stack, router } from "expo-router";
import * as Notifications from "expo-notifications";
import { isBiometricEnabled } from "../services/biometricPreferenceService";
import { validateSession } from "../services/biometricUnlock";
import { SessionExpiredError } from "../services/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator } from "react-native";
import { SessionContext, UnlockContext } from "../services/session";
import { getToken, removeSession } from "../services/tokenService";

export default function RootLayout() {
  const [role, setRole] = useState<string | null>();

  const [locked, setLocked] = useState(false);

  const pendingResponse = useRef<Notifications.NotificationResponse | null>(null);
  const handledNotifications = useRef(new Set<string>());

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse, currentRole: string) => {
      const data = response.notification.request.content.data;
      const orderId = data?.orderId;

      if (
        orderId === undefined ||
        orderId === null ||
        !/^\d+$/.test(String(orderId))
      ) {
        console.log("[NOTIFICATION] No valid order ID in notification.");
        return;
      }

      const notificationId = response.notification.request.identifier;
      if (handledNotifications.current.has(notificationId)) {
        return;
      }
      handledNotifications.current.add(notificationId);

      console.log("[NOTIFICATION] Order notification tapped:", orderId);

      router.push({
        pathname:
          currentRole === "ADMIN" ? "/admin-order-details" : "/order-details",
        params: {
          orderId: String(orderId),
        },
      });
    },
    [],
  );

  useEffect(() => {
    console.log("[NOTIFICATION] Initializing notification listeners");

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log(
          "[NOTIFICATION] Notification received:",
          notification.request.content.title,
        );
      },
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("[NOTIFICATION] Notification tapped");

        if (locked || !role) {
          pendingResponse.current = response;
          return;
        }

        handleNotificationResponse(response, role);
      });

    async function checkLastNotificationResponse() {
      try {
        const response =
          await Notifications.getLastNotificationResponseAsync();

        if (response) {
          console.log(
            "[NOTIFICATION] Found notification that launched the app",
          );
          pendingResponse.current = response;
        }
      } catch (error) {
        console.log(
          "[NOTIFICATION] Error retrieving launch notification:",
          error,
        );
      }
    }

    void checkLastNotificationResponse();

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [handleNotificationResponse, locked, role]);

  useEffect(() => {
    if (locked || !role || !pendingResponse.current) {
      return;
    }

    const response = pendingResponse.current;
    pendingResponse.current = null;
    handleNotificationResponse(response, role);
  }, [handleNotificationResponse, locked, role]);

  const finish = useCallback((next: string | null) => {
    setRole(next);
    setLocked(false);
  }, []);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        if (!(await getToken())) {
          if (active) setRole(null);
          return;
        }
        const user = await validateSession();
        const requiresUnlock = await isBiometricEnabled(user.userId);
        if (!active) return;
        if (requiresUnlock) setLocked(true);
        else setRole(user.role);
      } catch (error) {
        if (error instanceof SessionExpiredError) await removeSession().catch(() => {});
        if (active) setRole(null);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  if (role === undefined && !locked) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" color="#00796b" />;
  }

  return (
    <UnlockContext.Provider value={locked ? finish : null}>
    <SessionContext.Provider value={{ role: role ?? null, setRole }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!locked}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={locked}>
          <Stack.Screen name="biometric-unlock" />
        </Stack.Protected>
        <Stack.Protected guard={!locked && !role}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(role)}>
          <Stack.Screen name="products" />
          <Stack.Screen
            name="chat"
            options={{
              title: "QuickCart AI Assistant",
              headerShown: true,
            }}
          />
          <Stack.Screen name="profile" />
          <Stack.Screen name="analytics" options={{ title: "Analytics" }} />
          <Stack.Screen name="biometric-test" options={{ title: "Biometric Test" }} />
          <Stack.Screen name="notification-test" options={{ title: "Notification Test" }} />
        </Stack.Protected>
        <Stack.Protected guard={role === "ADMIN"}>
          <Stack.Screen name="admin-products" options={{ title: "Manage Products" }} />
          <Stack.Screen name="admin-add-product" options={{ title: "Add Product" }} />
          <Stack.Screen name="admin-edit-product" options={{ title: "Edit Product", headerShown: false }} />
          <Stack.Screen name="admin-orders" options={{ title: "Admin Orders" }} />
          <Stack.Screen name="admin-order-details" options={{ title: "Manage Order" }} />
        </Stack.Protected>
        <Stack.Protected guard={role === "CUSTOMER"}>
          <Stack.Screen name="orders" options={{ title: "My Orders" }} />
          <Stack.Screen name="order-details" options={{ title: "Order Details" }} />
          <Stack.Screen name="cart" options={{ title: "Shopping Cart" }} />
        </Stack.Protected>
      </Stack>
    </SessionContext.Provider>
    </UnlockContext.Provider>
  );
}
