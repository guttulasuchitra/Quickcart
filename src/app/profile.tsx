import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, Button, Platform, ScrollView, TextInput, StyleSheet, Switch, Text, View } from "react-native";
import EnrollmentButton from "../components/EnrollmentButton";
import { registerForPushNotifications } from "../services/notificationService";
import { saveUser } from "../services/tokenService";
import { getBiometricStatus, type BiometricStatus } from "../services/biometricService";
import { isBiometricEnabled, setBiometricEnabled } from "../services/biometricPreferenceService";
import { getCustomerProfile, updateCustomerProfile, type CustomerProfile } from "../services/customerService";
import { useAdminError } from "../hooks/useAdminRequest";

export default function Profile() {
  const [user, setUser] = useState<CustomerProfile | null>(null);
  const describeError = useAdminError();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  function reset(profile: CustomerProfile) {
    setName(profile.name);
    setPhone(profile.phoneNumber ?? "");
    setMessage("");
  }
  const [status, setStatus] = useState<BiometricStatus>();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const profile = await getCustomerProfile();
        if (!profile) throw new Error();
        const saved = await isBiometricEnabled(profile.userId);
        if (active) {
          setUser(profile);
          reset(profile);
          setEnabled(saved);
        }
      } catch (error) {
        if (active) setMessage(await describeError(error));
      }
    }
    async function refresh() {
      const current = await getBiometricStatus();
      if (active) setStatus(current);
    }
    void load();
    void refresh();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") void refresh();
    });
    return () => { active = false; subscription.remove(); };
  }, [describeError]);

  async function save() {
    if (!name.trim() || name.trim().length > 100) return setMessage("Enter a name of 1–100 characters.");
    if (!/^[+]?[0-9()\s-]{7,20}$/.test(phone.trim()) || !/\d/.test(phone))
      return setMessage("Enter a valid phone number.");
    setBusy(true);
    try {
      const updated = await updateCustomerProfile({ name: name.trim(), phoneNumber: phone.trim() });
      setUser(updated);
      reset(updated);
      await saveUser(updated);
      setMessage("Profile updated.");
    } catch (error) {
      setMessage(await describeError(error));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(next: boolean) {
    if (!user || busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (await setBiometricEnabled(user.userId, next)) {
        setEnabled(next);
        setMessage(next ? "Biometric Unlock Enabled. Reopen QuickCart to test it." : "Biometric unlock disabled.");
      } else {
        setMessage("Authentication was cancelled or failed. Unlock stays off.");
      }
    } catch {
      setMessage("Could not save the preference. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.title}>My Profile</Text>
      <Text>Full Name *</Text>
      <TextInput style={styles.field} accessibilityLabel="Full Name" value={name} onChangeText={setName} editable={!!user && !busy} />
      <Text>Email Address (read only)</Text>
      <Text selectable>{user?.email}</Text>
      <Text>Phone Number *</Text>
      <TextInput style={styles.field} accessibilityLabel="Phone Number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} editable={!!user && !busy} />
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Biometric Unlock</Text>
          <Switch accessibilityLabel="Biometric Unlock" value={enabled}
            disabled={busy || !user || (!enabled && !status?.biometricAvailable)}
            onValueChange={toggle} />
        </View>
        <Text>Biometric Unlock is {enabled ? "ON" : "OFF"}</Text>
        <Text>Require a device biometric when reopening your saved session. Anyone enrolled on this device can unlock it.</Text>
        <Text>{Platform.OS === "web" ? "Use the Android or iOS app for biometric unlock." : status?.message}</Text>
        {status?.hardwareAvailable && !status.enrolled && <EnrollmentButton />}
        {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      </View>
      {__DEV__ && user?.role === "CUSTOMER" && <NotificationTest />}
      <Button title="Save Changes" color="#00796b" disabled={busy || !user} onPress={save} />
      <Button title="Reset Changes" disabled={busy || !user} onPress={() => user && reset(user)} />
      <Button title="Back to Products" color="#00796b" disabled={busy} onPress={() => router.dismissTo("/products")} />
    </ScrollView>
  );
}

function NotificationTest() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState("");

  async function register() {
    setPending(true);
    setResult("");
    try {
      const token = await registerForPushNotifications();
      setResult("Expo Push Token\n" + token);
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Registration failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Push Notifications</Text>
      <Text>Request permission and display this device’s Expo push token for testing.</Text>
      <Button title={pending ? "Registering…" : "Register for Notifications"}
        color="#00796b" disabled={pending} onPress={register} />
      {!!result && <Text selectable accessibilityLiveRegion="polite">{result}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { backgroundColor: "white", padding: 12, borderRadius: 8 },
  page: { padding: 24, paddingTop: 60, gap: 12, flexGrow: 1, backgroundColor: "#f4f7f8" },
  card: { padding: 16, gap: 14, backgroundColor: "white", borderRadius: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 26, fontWeight: "bold", color: "#00695c" },
  label: { fontSize: 17, fontWeight: "bold", flexShrink: 1 },
});
