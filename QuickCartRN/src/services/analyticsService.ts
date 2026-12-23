import type { OrderResponse } from "../types/order";

export type MonthlyAnalyticsPoint = {
  monthKey: string;
  label: string;
  orderCount: number;
  customerCount: number;
  totalValue: number;
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function getMonthBucket(dateStr: string): { key: string; label: string } {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return { key: "unknown", label: "Unknown" };
  }
  const year = parsed.getFullYear();
  const month = parsed.getMonth();
  const key = `${year}-${String(month + 1).padStart(2, "0")}`;
  const label = `${MONTH_NAMES[month]} ${String(year).slice(-2)}`;
  return { key, label };
}

function getCustomerKey(order: OrderResponse): string {
  if (order.userId !== undefined && order.userId !== null) {
    return `user:${order.userId}`;
  }
  if (order.customerId !== undefined && order.customerId !== null) {
    return `customer:${order.customerId}`;
  }
  if (order.customerEmail) {
    return `email:${order.customerEmail.toLowerCase()}`;
  }
  if (order.customerName) {
    return `name:${order.customerName.toLowerCase()}`;
  }
  return `order:${order.orderId}`;
}

export function buildMonthlyAnalytics(
  orders: OrderResponse[],
): MonthlyAnalyticsPoint[] {
  const buckets = new Map<
    string,
    {
      label: string;
      orderCount: number;
      customers: Set<string>;
      totalValue: number;
    }
  >();

  for (const order of orders) {
    const { key, label } = getMonthBucket(order.orderDate);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        label,
        orderCount: 0,
        customers: new Set<string>(),
        totalValue: 0,
      };
      buckets.set(key, bucket);
    }

    bucket.orderCount += 1;
    bucket.customers.add(getCustomerKey(order));
    bucket.totalValue += Number(order.totalAmount) || 0;
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, bucket]) => ({
      monthKey,
      label: bucket.label,
      orderCount: bucket.orderCount,
      customerCount: bucket.customers.size,
      totalValue: bucket.totalValue,
    }));
}
