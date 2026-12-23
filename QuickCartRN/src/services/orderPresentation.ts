import type { OrderStatus } from "../types/order";

export function getStatusColor(status: OrderStatus) {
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

export function formatDate(date: string) {
  const parsedDate = new Date(date);

  return Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleString();
}

export function getAvailableActions(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "PLACED":
      return ["CONFIRMED", "CANCELLED"];

    case "CONFIRMED":
      return ["SHIPPED", "CANCELLED"];

    case "SHIPPED":
      return ["DELIVERED"];

    case "DELIVERED":
    case "CANCELLED":
      return [];

    default:
      return [];
  }
}

