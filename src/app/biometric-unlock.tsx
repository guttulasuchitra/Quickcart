import { useContext } from "react";
import UnlockScreen from "../components/UnlockScreen";
import { UnlockContext } from "../services/session";

export default function BiometricUnlock() {
  const finish = useContext(UnlockContext);
  return finish ? <UnlockScreen finish={finish} /> : null;
}
