package com.example.quickCart.dto;

public record PlaceOrderResponse(
    String message,
    OrderResponse order
) {
}
