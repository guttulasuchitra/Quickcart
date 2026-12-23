import { useCallback, useEffect, useRef, useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import { validateSession } from "../services/biometricUnlock";
import { authenticateWithBiometrics } from "../services/biometricService";
import { SessionExpiredError } from "../services/api";
import { removeSession } from "../services/tokenService";

export default function UnlockScreen({ finish }: { finish: (role: string | null) => void }) {
  const [message, setMessage] = useState("Confirm your identity to continue.");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const run = useCallback(async (password: boolean) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      if (password) {
        await removeSession();
        finish(null);
        return;
      }
      if (!(await authenticateWithBiometrics())) {
        setMessage("Still locked. Try again or sign in with your password.");
        return;
      }
      finish((await validateSession()).role);
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        await removeSession().catch(() => {});
        finish(null);
        return;
      }
      setMessage("Could not verify your session. Check your connection and retry.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [finish]);

  useEffect(() => {
    const timer = setTimeout(() => void run(false), 0);
    return () => clearTimeout(timer);
  }, [run]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Biometric Unlock</Text>
      <Text accessibilityLiveRegion="polite">{message}</Text>
      <Button disabled={busy} color="#00796b" title="Unlock with Biometrics" onPress={() => run(false)} />
      <Button disabled={busy} title="Use Email and Password Instead" onPress={() => run(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 18, backgroundColor: "#f4f7f8" },
  title: { fontWeight: "bold", fontSize: 24, color: "#00695c" },
});
