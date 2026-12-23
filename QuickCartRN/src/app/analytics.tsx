import { useCallback, useContext, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";

import MonthlyBarChart from "../components/MonthlyBarChart";
import { buildMonthlyAnalytics } from "../services/analyticsService";
import { SessionExpiredError } from "../services/api";
import { getAllOrders, getOrders } from "../services/orderService";
import { SessionContext } from "../services/session";
import { removeSession } from "../services/tokenService";
import type { OrderResponse } from "../types/order";

function formatCurrency(amount: number) {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export default function AnalyticsScreen() {
  const { role, setRole } = useContext(SessionContext);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sequence = useRef(0);

  const isAdmin = role === "ADMIN";

  const loadAnalytics = useCallback(
    async (isRefresh = false) => {
      const request = ++sequence.current;
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const data = isAdmin ? await getAllOrders() : await getOrders();
        if (sequence.current === request) {
          setOrders(data);
        }
      } catch (err) {
        if (err instanceof SessionExpiredError) {
          await removeSession();
          setRole(null);
          return;
        }
        if (sequence.current === request) {
          setError(
            err instanceof Error ? err.message : "Failed to load analytics.",
          );
        }
      } finally {
        if (sequence.current === request) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [isAdmin, setRole],
  );

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
      return () => {
        sequence.current += 1;
      };
    }, [loadAnalytics]),
  );

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/products");
    }
  }

  const monthlyData = buildMonthlyAnalytics(orders);
  const totalOrders = orders.length;
  const totalOrderValue = orders.reduce(
    (sum, order) => sum + (Number(order.totalAmount) || 0),
    0,
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Pressable accessibilityRole="button" onPress={goBack}>
            <Text style={styles.backLink}>← Back to Dashboard</Text>
          </Pressable>
          <Text style={styles.heading}>
            {isAdmin ? "Admin Analytics 📊" : "My Analytics 📊"}
          </Text>
          <Text style={styles.subtitle}>
            {isAdmin
              ? "Month-wise customer orders and total revenue"
              : "Your monthly order count and spending"}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          style={styles.refreshButton}
          onPress={() => loadAnalytics(true)}
          disabled={loading || refreshing}
        >
          <Text style={styles.refreshText}>
            {refreshing ? "Refreshing..." : "Refresh"}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00796b" />
          <Text style={styles.message}>Loading analytics...</Text>
        </View>
      ) : error && orders.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.retryButton}
            onPress={() => loadAnalytics()}
          >
            <Text style={styles.refreshText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>
                {isAdmin ? "Total Orders" : "My Orders"}
              </Text>
              <Text style={styles.summaryValue}>{totalOrders}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Order Value</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(totalOrderValue)}
              </Text>
            </View>
          </View>

          {isAdmin ? (
            <>
              <MonthlyBarChart
                title="Customers Placing Orders (Month-wise)"
                subtitle="Number of customers who placed orders each month"
                data={monthlyData.map((point) => ({
                  label: point.label,
                  value: point.customerCount,
                }))}
                barColor="#00796b"
              />
              <MonthlyBarChart
                title="All Customers Order Value (Month-wise)"
                subtitle="Total order value across all customers per month"
                data={monthlyData.map((point) => ({
                  label: point.label,
                  value: point.totalValue,
                }))}
                barColor="#1565c0"
                formatValue={formatCurrency}
              />
            </>
          ) : (
            <>
              <MonthlyBarChart
                title="Monthly Orders"
                subtitle="Number of orders placed each month"
                data={monthlyData.map((point) => ({
                  label: point.label,
                  value: point.orderCount,
                }))}
                barColor="#00796b"
              />
              <MonthlyBarChart
                title="Monthly Total Order Value"
                subtitle="Total order value spent each month"
                data={monthlyData.map((point) => ({
                  label: point.label,
                  value: point.totalValue,
                }))}
                barColor="#1565c0"
                formatValue={formatCurrency}
              />
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 10,
    marginBottom: 16,
    gap: 12,
  },
  backLink: {
    fontSize: 14,
    fontWeight: "600",
    color: "#00796b",
    marginBottom: 6,
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  subtitle: {
    fontSize: 13,
    color: "#666666",
    marginTop: 4,
  },
  refreshButton: {
    backgroundColor: "#00796b",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  refreshText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 13,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 14,
    elevation: 2,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#666666",
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#00695c",
    marginTop: 4,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  message: {
    marginTop: 12,
    color: "#555555",
  },
  error: {
    color: "#b91c1c",
    textAlign: "center",
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: "#00796b",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
});
