import { createContext } from "react";

export const SessionContext = createContext({
  role: null as string | null,
  setRole: (_role: string | null) => {},
});

export const UnlockContext = createContext<((role: string | null) => void) | null>(null);
