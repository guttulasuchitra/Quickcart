import { Platform } from "react-native";
import { getItemAsync, setItemAsync, deleteItemAsync } from "./sessionStorage";
import { authenticateWithBiometrics } from "./biometricService";


const key = (id: number) => "quickcart_biometric_" + id;

export async function isBiometricEnabled(id: number) {
  return Platform.OS !== "web" && (await getItemAsync(key(id))) === "on";
}

export async function setBiometricEnabled(id: number, enable: boolean) {
  if (enable) {
    if (!(await authenticateWithBiometrics())) return false;
    await setItemAsync(key(id), "on");
  } else {
    await removeBiometricPreference(id);
  }
  return true;
}

export function removeBiometricPreference(id: number) {
  return deleteItemAsync(key(id));
}
