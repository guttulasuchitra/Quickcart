import { Linking } from "react-native";
import { getCustomerProfile } from "./customerService";
import { SessionExpiredError } from "./api";
import { getUser, saveUser } from "./tokenService";

export async function openEnrollment() {
  try {
    await Linking.sendIntent("android.settings.BIOMETRIC_ENROLL");
  } catch {
    await Linking.sendIntent("android.settings.SECURITY_SETTINGS");
  }
}

// Bind the saved preference to the identity confirmed by Spring Security.
export async function validateSession() {
  const saved = await getUser();
  const current = await getCustomerProfile();
  if (!saved || current.userId !== saved.userId || current.email !== saved.email ||
      current.role !== saved.role || !["ADMIN", "CUSTOMER"].includes(current.role)) {
    throw new SessionExpiredError("Please sign in again.");
  }
  await saveUser(current);
  return current;
}
