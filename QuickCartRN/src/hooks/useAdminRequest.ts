import { useCallback, useContext } from "react";
import { SessionExpiredError } from "../services/api";
import { SessionContext } from "../services/session";
import { removeSession } from "../services/tokenService";

export function useAdminError() {
  const { setRole } = useContext(SessionContext);
  return useCallback(async (err: unknown) => {
    if (err instanceof SessionExpiredError) {
      try {
        await removeSession();
      } catch {
        console.warn("Unable to clear expired session");
      } finally {
        setRole(null);
      }
    }
    return err instanceof Error ? err.message : "Unable to complete the request.";
  }, [setRole]);
}
