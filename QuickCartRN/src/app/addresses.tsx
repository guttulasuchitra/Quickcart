import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Button, ScrollView, Text, TextInput, View } from "react-native";
import { useAdminError } from "../hooks/useAdminRequest";
import { getAddresses, saveAddresses } from "../services/customerService";

export default function Addresses() {
  const [rows, setRows] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const describeError = useAdminError();
  useEffect(() => {
    let active = true;
    getAddresses().then(data => {
      if (active) {
        setRows(data.addresses);
        setReady(true);
      }
    }).catch(async error => { if (active) setMessage(await describeError(error)); });
    return () => { active = false; };
  }, [describeError]);

  async function save() {
    if (rows.some(row => !row.trim())) return setMessage("Fill or remove empty addresses.");
    setReady(false);
    try {
      setRows((await saveAddresses(rows.map(row => row.trim()))).addresses);
      setMessage("Addresses saved.");
    } catch (error) {
      setMessage(await describeError(error));
    } finally {
      setReady(true);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60, gap: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", color: "#00695c" }}>My Addresses</Text>
      {ready && !rows.length && <Text>No addresses yet.</Text>}
      {rows.map((address, index) => (
        <View key={index}>
          <TextInput accessibilityLabel={"Address " + (index + 1)} multiline maxLength={400}
            editable={ready} placeholder="Street, city and postal code" value={address}
            style={{ backgroundColor: "white", padding: 12, minHeight: 80 }}
            onChangeText={value => { setMessage(""); setRows(rows.map((r, i) => i === index ? value : r)); }} />
          <Button title="Remove" color="#ad3232" disabled={!ready}
            onPress={() => { setRows(rows.filter((_, i) => i !== index)); setMessage("Save to apply removal."); }} />
        </View>
      ))}
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Button title="Add Address" disabled={!ready || rows.length >= 20}
        onPress={() => { setMessage(""); setRows([...rows, ""]); }} />
      <Button title="Save Changes" disabled={!ready} color="#00796b" onPress={save} />
      <Button title="Back to Products" onPress={() => router.dismissTo("/products")} />
    </ScrollView>
  );
}
