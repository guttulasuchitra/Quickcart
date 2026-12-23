package com.example.quickCart.event;

import com.example.quickCart.Entity.OrderStatus;

public record OrderStatusChangedEvent(
        Long orderId,
        Long customerId,
        OrderStatus newStatus) {
}
