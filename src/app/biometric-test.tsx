import EnrollmentButton from "../components/EnrollmentButton";
import { router } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";

import {
  getBiometricStatus,
  authenticateWithBiometrics,
  getBiometricTypeNames,
  type BiometricStatus,
} from "../services/biometricService";

export default function BiometricTestScreen() {
  const [status, setStatus] = useState<BiometricStatus | null>(null);
  const [result, setResult] = useState("Not tested yet");
  const [loading, setLoading] = useState(false);

  async function checkBiometrics() {
    setLoading(true);

    try {
      const biometricStatus = await getBiometricStatus();
      setStatus(biometricStatus);

      setResult("Device capability check completed.");
    } finally {
      setLoading(false);
    }
  }

  async function testAuthentication() {
    setLoading(true);
    setResult("Waiting for biometric authentication...");

    try {
      const success = await authenticateWithBiometrics();

      if (success) {
        setResult("SUCCESS: Biometric authentication passed.");
        Alert.alert("QuickCart", "Biometric authentication successful!");
      } else {
        setResult("FAILED or CANCELLED: Authentication was not successful.");
        Alert.alert("QuickCart", "Biometric authentication was not successful.");
      }
    } finally {
      setLoading(false);
    }
  }

  const biometricNames = status
    ? getBiometricTypeNames(status.supportedTypes)
    : [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>QuickCart Biometric Test</Text>

      <Text style={styles.description}>
        Test fingerprint and facial authentication on this device.
      </Text>

      <View style={styles.button}>
        <Button
          title="Check Biometric Capability"
          onPress={checkBiometrics}
          disabled={loading}
        />
      </View>

      {status && (
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>Device Information</Text>

          <Text>Hardware available: {String(status.hardwareAvailable)}</Text>
          <Text>Biometrics enrolled: {String(status.enrolled)}</Text>
          <Text>
            Biometric available: {String(status.biometricAvailable)}
          </Text>
          <Text>
            Supported types: {biometricNames.join(", ") || "None detected"}
          </Text>

          <Text style={styles.message}>{status.message}</Text>
          {status.hardwareAvailable && !status.enrolled && <EnrollmentButton />}
        </View>
      )}

      <View style={styles.button}>
        <Button
          title="Test Biometric Authentication"
          onPress={testAuthentication}
          disabled={loading || !status?.biometricAvailable}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Authentication Result</Text>
        <Text>{result}</Text>
      </View>
      <Button title="My Profile" color="#00796b" onPress={() => router.push("/profile")} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: "#f4f7f8",
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#00796b",
  },
  description: {
    fontSize: 15,
    marginBottom: 24,
  },
  button: {
    marginVertical: 12,
  },
  card: {
    backgroundColor: "#ffffff",
    padding: 16,
    marginVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  message: {
    marginTop: 8,
    fontWeight: "600",
  },
});
