import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { registerForPushNotifications } from "../services/notificationService";

export default function NotificationTestScreen() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    try {
      setLoading(true);

      const pushToken = await registerForPushNotifications();

      setToken(pushToken);

      Alert.alert(
        "Registration Successful",
        "QuickCart has obtained its Expo Push Token."
      );
    } catch (error) {
      Alert.alert(
        "Registration Failed",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>QuickCart Notifications</Text>

      <Text style={styles.description}>
        Register this device to receive QuickCart push notifications.
      </Text>

      <Pressable
        style={styles.button}
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Register for Notifications
          </Text>
        )}
      </Pressable>

      {token !== "" && (
        <View style={styles.tokenContainer}>
          <Text style={styles.success}>Registration Successful!</Text>

          <Text style={styles.label}>Expo Push Token:</Text>

          <Text selectable style={styles.token}>
            {token}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#F5F7FA",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#208AEF",
  },
  description: {
    fontSize: 15,
    color: "#555555",
    marginBottom: 25,
  },
  button: {
    backgroundColor: "#208AEF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  tokenContainer: {
    marginTop: 25,
    padding: 15,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
  },
  success: {
    color: "green",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 15,
  },
  label: {
    fontWeight: "bold",
    marginBottom: 8,
  },
  token: {
    fontSize: 13,
    color: "#333333",
  },
});
