import { Button, Platform, Text, View } from "react-native";
import { useState } from "react";
import { openEnrollment } from "../services/biometricUnlock";

export default function EnrollmentButton() {
  const [failed, setFailed] = useState(false);
  if (Platform.OS !== "android") return null;
  return (
    <View style={{ gap: 8 }}>
      <Button title="Enroll fingerprint" color="#00796b"
        onPress={() => openEnrollment().catch(() => setFailed(true))} />
      <Text>{failed ? "Open Settings → Security → Fingerprint manually." :
        "Set a screen lock in Android, enroll your fingerprint, then return to QuickCart."}</Text>
    </View>
  );
}
