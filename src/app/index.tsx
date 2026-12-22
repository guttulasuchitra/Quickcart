import { useContext } from "react";
import { SessionContext } from "../services/session";
import LoginScreen from "./login";
import HomeScreen from "./products";

export default function Index() {
  const { role } = useContext(SessionContext);
  return role ? <HomeScreen /> : <LoginScreen />;
}
