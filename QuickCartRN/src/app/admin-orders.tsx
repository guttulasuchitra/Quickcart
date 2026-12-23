import { useCallback, useRef, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAdminError } from "../hooks/useAdminRequest";
import { getStatusColor, formatDate } from "../services/orderPresentation";
import { router, useFocusEffect } from "expo-router";

import { getAllOrders } from "../services/orderService";

import type { OrderResponse } from "../types/order";

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const describeError = useAdminError();
  const sequence = useRef(0);
  const loadOrders = useCallback(async (isRefresh = false) => {
    const request = ++sequence.current;
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const data = await getAllOrders();

      if (sequence.current === request) setOrders(data);
    } catch (err) {
      if (sequence.current === request) setError(await describeError(err));
    } finally {
      if (sequence.current === request) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [describeError]);

  useFocusEffect(useCallback(() => {
    loadOrders();
    return () => { sequence.current++; };
  }, [loadOrders]));

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/products");
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading all orders...</Text>
      </View>
    );
  }

  if (error && orders.length === 0) {
    return (
      <View style={styles.center}>
        <Pressable accessibilityRole="button" onPress={back}><Text style={styles.backLink}>← Back to Products</Text></Pressable>
        <Text style={styles.error}>{error}</Text>

        <Pressable accessibilityRole="button"
          style={styles.primaryButton}
          onPress={() => loadOrders()}
        >
          <Text style={styles.buttonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  const totalOrders = orders.length;
  const placedOrders = orders.filter(
    (order) => order.status === "PLACED",
  ).length;
  const completedOrders = orders.filter(
    (order) => order.status === "DELIVERED",
  ).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={back}>
          <Text style={styles.backLink}>← Back to Products</Text>
        </Pressable>

        <Text style={styles.heading}>Admin Order Management</Text>

        <Pressable accessibilityRole="button"
          style={styles.refreshButton}
          disabled={refreshing}
          onPress={() => loadOrders(true)}
        >
          {refreshing ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Refresh Orders ↻</Text>
          )}
        </Pressable>
      </View>

      {error ? (
        <Text style={styles.refreshError}>{error}</Text>
      ) : null}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Dashboard Summary */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalOrders}</Text>
            <Text style={styles.summaryLabel}>Total Orders</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{placedOrders}</Text>
            <Text style={styles.summaryLabel}>New Orders</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{completedOrders}</Text>
            <Text style={styles.summaryLabel}>Delivered</Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>All Customer Orders</Text>

        {orders.length === 0 ? (
          <Text style={styles.emptyMessage}>No orders found.</Text>
        ) : (
          orders.map((order) => (
            <Pressable accessibilityRole="button"
              key={order.orderId}
              style={styles.orderCard}
              onPress={() =>
                router.push({
                  pathname: "/admin-order-details",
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

              <Text style={styles.date}>
                {formatDate(order.orderDate)}
              </Text>

              <View style={styles.divider} />

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Products</Text>
                <Text style={styles.value}>
                  {order.items.length}
                </Text>
              </View>

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Total Quantity</Text>
                <Text style={styles.value}>
                  {order.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  )}
                </Text>
              </View>

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Order Amount</Text>
                <Text style={styles.totalAmount}>
                  ₹{order.totalAmount.toFixed(2)}
                </Text>
              </View>

              <Text style={styles.detailsLink}>
                Manage Order →
              </Text>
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
    fontSize: 23,
    fontWeight: "bold",
    color: "#00695c",
  },
  refreshButton: {
    backgroundColor: "#00796b",
    padding: 10,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 12,
  },
  scrollContent: {
    paddingBottom: 25,
  },
  summaryContainer: {
    flexDirection: "row",
    margin: 8,
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    elevation: 2,
  },
  summaryNumber: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#00695c",
  },
  summaryLabel: {
    fontSize: 11,
    color: "#666666",
    textAlign: "center",
    marginTop: 5,
  },
  sectionHeading: {
    fontSize: 19,
    fontWeight: "bold",
    margin: 12,
  },
  orderCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 12,
    marginVertical: 7,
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
  date: {
    color: "#777777",
    marginTop: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#eeeeee",
    marginVertical: 12,
  },
  orderInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 5,
  },
  label: {
    color: "#666666",
  },
  value: {
    fontWeight: "bold",
  },
  totalAmount: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#00695c",
  },
  detailsLink: {
    color: "#00796b",
    fontWeight: "bold",
    textAlign: "right",
    marginTop: 12,
  },
  message: {
    marginTop: 10,
    color: "#777777",
  },
  error: {
    color: "#d32f2f",
    marginBottom: 15,
    textAlign: "center",
  },
  refreshError: {
    color: "#d32f2f",
    padding: 10,
  },
  emptyMessage: {
    textAlign: "center",
    padding: 30,
    color: "#777777",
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
});
