import * as LocalAuthentication from "expo-local-authentication";

export type BiometricStatus = {
  hardwareAvailable: boolean;
  enrolled: boolean;
  supportedTypes: LocalAuthentication.AuthenticationType[];
  biometricAvailable: boolean;
  message: string;
};

// Check device biometric capabilities
export async function getBiometricStatus(): Promise<BiometricStatus> {
  try {
    const hardwareAvailable =
      await LocalAuthentication.hasHardwareAsync();

    const enrolled =
      await LocalAuthentication.isEnrolledAsync();

    const supportedTypes =
      await LocalAuthentication.supportedAuthenticationTypesAsync();

    const biometricAvailable =
      hardwareAvailable && enrolled;

    let message = "Biometric authentication is unavailable.";

    if (!hardwareAvailable) {
      message = "This device does not support biometric authentication.";
    } else if (!enrolled) {
      message = "No fingerprint or face recognition is enrolled on this device.";
    } else if (biometricAvailable) {
      message = "Biometric authentication is available.";
    }

    return {
      hardwareAvailable,
      enrolled,
      supportedTypes,
      biometricAvailable,
      message,
    };
  } catch (error) {
    console.log("Biometric capability check error:", error);

    return {
      hardwareAvailable: false,
      enrolled: false,
      supportedTypes: [],
      biometricAvailable: false,
      message: "Unable to check biometric capabilities.",
    };
  }
}

// Authenticate using the device's biometric prompt
export async function authenticateWithBiometrics(): Promise<boolean> {
  try {
    const status = await getBiometricStatus();

    if (!status.biometricAvailable) {
      console.log(status.message);
      return false;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock QuickCart",
      cancelLabel: "Cancel",
      disableDeviceFallback: true,
      fallbackLabel: "",
      biometricsSecurityLevel: "strong",
    });

    return result.success;
  } catch (error) {
    console.log("Biometric authentication error:", error);
    return false;
  }
}

// Identify the enrolled biometric types
export function getBiometricTypeNames(
  types: LocalAuthentication.AuthenticationType[]
): string[] {
  const names: string[] = [];

  if (
    types.includes(
      LocalAuthentication.AuthenticationType.FINGERPRINT
    )
  ) {
    names.push("Fingerprint");
  }

  if (
    types.includes(
      LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
    )
  ) {
    names.push("Face Recognition");
  }

  if (
    types.includes(
      LocalAuthentication.AuthenticationType.IRIS
    )
  ) {
    names.push("Iris Recognition");
  }

  return names;
}
