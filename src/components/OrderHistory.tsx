import { useCallback, useContext, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import { SessionContext } from "../services/session";
import { SessionExpiredError } from "../services/api";
import { removeSession } from "../services/tokenService";
import { getOrders, getOrder } from "../services/orderService";

import type { OrderResponse, OrderStatus } from "../types/order";

export default function OrderHistory({ orderId }: { orderId?: string }) {
  const [retry, setRetry] = useState(0);
  return <OrderList key={retry} orderId={orderId} retryRequest={() => setRetry(n => n + 1)} />;
}

function OrderList({ orderId, retryRequest }: { orderId?: string; retryRequest: () => void }) {
  const { setRole } = useContext(SessionContext);
  const details = orderId !== undefined;
  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(details ? "/orders" : "/products");
  }

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  useFocusEffect(useCallback(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function refresh(background = false) {
      try {
        const data = orderId === undefined ? await getOrders() : [await getOrder(orderId)];
        if (!active) return;
        setOrders(data);
        setError(null);
        // Poll only while an order can still change.
        if (data.some(order => !["DELIVERED", "CANCELLED"].includes(order.status))) {
          timer = setTimeout(() => refresh(true), 5000);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof SessionExpiredError) {
          try {
            await removeSession();
          } catch {
            console.warn("Unable to clear expired session");
          }
          setRole(null);
        } else if (background) {
          setError("Unable to refresh orders. Retrying...");
          timer = setTimeout(() => refresh(true), 10000);
        } else {
          setError(err instanceof Error ? err.message : "Unable to load orders.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, setRole]));

  function getStatusColor(status: OrderStatus) {
    switch (status) {
      case "PLACED":
        return "#1565c0";
      case "CONFIRMED":
        return "#00897b";
      case "SHIPPED":
        return "#ef6c00";
      case "DELIVERED":
        return "#2e7d32";
      case "CANCELLED":
        return "#c62828";
      default:
        return "#616161";
    }
  }

  function formatDate(date: string) {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleString();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading your orders...</Text>
      </View>
    );
  }

  if (error && !orders.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>

        <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={retryRequest}>
          <Text style={styles.buttonText}>Try Again</Text>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={goBack}>
          <Text style={styles.backLink}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={goBack}>
          <Text style={styles.backLink}>{details ? "← My Orders" : "← Continue Shopping"}</Text>
        </Pressable>

        <Text style={styles.heading}>{details ? "Order Details" : "My Orders"}</Text>
      </View>

      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {orders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📦</Text>

            <Text style={styles.emptyHeading}>No orders yet</Text>

            <Text style={styles.message}>
              Your orders will appear here after checkout.
            </Text>

            <Pressable
              accessibilityRole="button"
              style={styles.primaryButton}
              onPress={goBack}
            >
              <Text style={styles.buttonText}>Start Shopping</Text>
            </Pressable>
          </View>
        ) : (
          orders.map((order) => (
            <Pressable
              key={order.orderId}
              disabled={details}
              accessibilityRole={details ? undefined : "button"}
              style={styles.orderCard}
              onPress={() =>
                router.push({
                  pathname: "/order-details",
                  params: { orderId: String(order.orderId) },
                })
              }
            >
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>
                  Order #{order.orderId}
                </Text>

                <Text
                  style={[
                    styles.status,
                    { color: getStatusColor(order.status) },
                  ]}
                >
                  {order.status}
                </Text>
              </View>

              <Text style={styles.orderDate}>
                {formatDate(order.orderDate)}
              </Text>

              <View style={styles.divider} />

              {order.items.map((item, index) => (
                <View key={`${item.productId}-${index}`} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.productName}{details ? " · ₹" + item.unitPrice.toFixed(2) : ""} × {item.quantity}
                  </Text>

                  <Text style={styles.itemPrice}>
                    ₹{item.subtotal.toFixed(2)}
                  </Text>
                </View>
              ))}

              <View style={styles.divider} />

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Order Total</Text>

                <Text style={styles.totalAmount}>
                  ₹{order.totalAmount.toFixed(2)}
                </Text>
              </View>

              {!details && <Text style={styles.detailsLink}>
                View Order Details →
              </Text>}
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  header: {
    backgroundColor: "#ffffff",
    padding: 16,
  },
  backLink: {
    color: "#00796b",
    fontSize: 15,
    marginBottom: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00695c",
  },
  scrollContent: {
    paddingBottom: 25,
  },
  message: {
    color: "#777777",
    marginTop: 10,
    textAlign: "center",
  },
  error: {
    color: "#d32f2f",
    textAlign: "center",
    marginBottom: 16,
  },
  emptyContainer: {
    alignItems: "center",
    padding: 40,
  },
  emptyIcon: {
    fontSize: 55,
  },
  emptyHeading: {
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 15,
  },
  orderCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 12,
    marginVertical: 8,
    padding: 16,
    borderRadius: 10,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderId: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#00695c",
  },
  status: {
    fontWeight: "bold",
    fontSize: 13,
  },
  orderDate: {
    color: "#777777",
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#eeeeee",
    marginVertical: 12,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 5,
    gap: 12,
  },
  itemName: {
    flex: 1,
    color: "#333333",
  },
  itemPrice: {
    fontWeight: "500",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "bold",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#00695c",
  },
  detailsLink: {
    color: "#00796b",
    fontWeight: "bold",
    marginTop: 14,
    textAlign: "right",
  },
  primaryButton: {
    backgroundColor: "#00796b",
    padding: 13,
    borderRadius: 8,
    marginTop: 20,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
