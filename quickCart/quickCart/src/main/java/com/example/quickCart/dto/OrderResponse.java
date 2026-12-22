package com.example.quickCart.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.example.quickCart.Entity.OrderStatus;

public record OrderResponse(
    Long orderId,
    LocalDateTime orderDate,
    OrderStatus status,
    BigDecimal totalAmount,
    List<OrderItemResponse> items
) {
}
