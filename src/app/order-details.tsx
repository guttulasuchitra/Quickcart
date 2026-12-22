import { useLocalSearchParams } from "expo-router";
import OrderHistory from "../components/OrderHistory";

export default function OrderDetailsScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === "string" ? orderId : "";
  return <OrderHistory key={id} orderId={id} />;
}
