package com.example.quickCart.dto;

public record PaymentOrderResponse(
        Long orderId,
        Long paymentId,
        String razorpayOrderId,
        String razorpayKeyId,
        Long amount,
        String currency,
        Integer attemptNumber
) {
}
