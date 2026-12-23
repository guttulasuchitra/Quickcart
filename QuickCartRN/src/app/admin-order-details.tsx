import { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAdminError } from "../hooks/useAdminRequest";
import { getStatusColor, formatDate, getAvailableActions } from "../services/orderPresentation";
import { router, useLocalSearchParams } from "expo-router";

import {
  getAdminOrder,
  updateOrderStatus,
} from "../services/orderService";

import type { OrderResponse, OrderStatus } from "../types/order";

export default function AdminOrderDetailsScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  return <ManageOrder key={orderId} orderId={orderId} />;
}

function ManageOrder({ orderId }: { orderId: string }) {

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [next, setNext] = useState<OrderStatus | null>(null);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  const describeError = useAdminError();

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/admin-orders");
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (typeof orderId !== "string" || !/^[1-9]\d*$/.test(orderId) ||
            !Number.isSafeInteger(Number(orderId))) throw new Error("Invalid order ID.");
        const data = await getAdminOrder(Number(orderId));
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(await describeError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [orderId, describeError]);

  async function handleStatusUpdate() {
    if (!order || !next || busy.current) return;
    busy.current = true;
    setUpdating(true);
    setNotice("");
    try {
      const updated = await updateOrderStatus(order.orderId, next);
      setOrder(updated);
      setNotice(`Order #${updated.orderId} is now ${updated.status}.`);
    } catch (err) {
      setNotice(await describeError(err));
    } finally {
      setNext(null);
      busy.current = false;
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading order details...</Text>
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {error ?? "Order not found."}
        </Text>

        <Pressable accessibilityRole="button"
          style={styles.primaryButton}
          onPress={back}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const availableActions = getAvailableActions(order.status);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={back}>
          <Text style={styles.backLink}>← Back to All Orders</Text>
        </Pressable>

        <Text style={styles.heading}>Manage Order</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Order Information */}
        <View style={styles.card}>
          <Text style={styles.orderId}>
            Order #{order.orderId}
          </Text>

          <Text style={styles.date}>
            Order Date: {formatDate(order.orderDate)}
          </Text>

          <View style={styles.statusRow}>
            <Text style={styles.label}>Current Status</Text>

            <Text
              style={[
                styles.status,
                { color: getStatusColor(order.status) },
              ]}
            >
              {order.status}
            </Text>
          </View>
        </View>

        {/* Products */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>
            Ordered Products
          </Text>

          {order.items.map((item, index) => (
            <View
              key={`${item.productId}-${index}`}
              style={styles.itemContainer}
            >
              <Text style={styles.productName}>
                {item.productName}
              </Text>

              <Text style={styles.productId}>
                Product ID: {item.productId}
              </Text>

              <View style={styles.itemRow}>
                <Text style={styles.label}>Unit Price</Text>
                <Text>₹{item.unitPrice.toFixed(2)}</Text>
              </View>

              <View style={styles.itemRow}>
                <Text style={styles.label}>Quantity</Text>
                <Text>{item.quantity}</Text>
              </View>

              <View style={styles.itemRow}>
                <Text style={styles.label}>Subtotal</Text>
                <Text style={styles.subtotal}>
                  ₹{item.subtotal.toFixed(2)}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Order Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>
            Order Summary
          </Text>

          <View style={styles.itemRow}>
            <Text style={styles.label}>Total Products</Text>
            <Text>{order.items.length}</Text>
          </View>

          <View style={styles.itemRow}>
            <Text style={styles.label}>Total Quantity</Text>
            <Text>
              {order.items.reduce(
                (total, item) => total + item.quantity,
                0,
              )}
            </Text>
          </View>

          <View style={styles.itemRow}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalAmount}>
              ₹{order.totalAmount.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Status Management */}
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>
            Update Order Status
          </Text>

          {notice ? <Text accessibilityRole="alert" style={styles.message}>{notice}</Text> : null}
          {next ? (
            <>
              <Text style={styles.message}>
                Change order #{order.orderId} from {order.status} to {next}?
                {next === "CANCELLED" ? " This restores all ordered quantities to inventory." : ""}
              </Text>
              <Pressable accessibilityRole="button" disabled={updating} onPress={handleStatusUpdate}
                style={[styles.statusButton, next === "CANCELLED" ? styles.cancelButton : styles.updateButton]}>
                <Text style={styles.buttonText}>{updating ? "Updating..." : "Yes, Update"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={updating} onPress={() => setNext(null)} style={{ padding: 14 }}>
                <Text style={styles.backLink}>No, keep current status</Text>
              </Pressable>
            </>
          ) : availableActions.length === 0 ? (
            <Text style={styles.message}>
              This order has reached its final status.
              No further status changes are permitted.
            </Text>
          ) : (
            <>
              <Text style={styles.message}>
                Select an allowed next status:
              </Text>

              {availableActions.map((status) => (
                <Pressable accessibilityRole="button"
                  key={status}
                  disabled={updating}
                  style={[
                    styles.statusButton,
                    status === "CANCELLED"
                      ? styles.cancelButton
                      : styles.updateButton,
                    updating && styles.disabledButton,
                  ]}
                  onPress={() => { setNotice(""); setNext(status); }}
                >
                  <Text style={styles.buttonText}>
                    {updating
                      ? "Updating..."
                      : `Change to ${status}`}
                  </Text>
                </Pressable>
              ))}

              {updating && (
                <ActivityIndicator
                  color="#00796b"
                  style={{ marginTop: 12 }}
                />
              )}
            </>
          )}
        </View>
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
    paddingBottom: 30,
  },
  card: {
    backgroundColor: "#ffffff",
    marginHorizontal: 12,
    marginVertical: 8,
    padding: 16,
    borderRadius: 10,
    elevation: 2,
  },
  orderId: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#00695c",
  },
  date: {
    color: "#777777",
    marginTop: 10,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  status: {
    fontWeight: "bold",
    fontSize: 15,
  },
  sectionHeading: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#00695c",
    marginBottom: 12,
  },
  itemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
    paddingVertical: 12,
  },
  productName: {
    fontSize: 17,
    fontWeight: "bold",
  },
  productId: {
    color: "#777777",
    fontSize: 12,
    marginTop: 4,
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 6,
  },
  label: {
    color: "#666666",
  },
  subtotal: {
    fontWeight: "bold",
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "bold",
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  message: {
    color: "#777777",
    marginTop: 8,
    lineHeight: 21,
  },
  statusButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 12,
  },
  updateButton: {
    backgroundColor: "#00796b",
  },
  cancelButton: {
    backgroundColor: "#c62828",
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButton: {
    backgroundColor: "#00796b",
    padding: 13,
    borderRadius: 8,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  error: {
    color: "#d32f2f",
    textAlign: "center",
    marginBottom: 16,
  },
});
