package com.example.quickCart.dto;

public record PaymentVerificationResponse(
        Long orderId,
        Long paymentId,
        String paymentStatus,
        String orderStatus,
        String message
) {
}
