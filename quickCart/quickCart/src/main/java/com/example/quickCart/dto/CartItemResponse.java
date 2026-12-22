package com.example.quickCart.dto;

public record CartItemResponse(
        Long itemId,
        Long productId,
        String productName,
        double unitPrice,
        int quantity,
        double subtotal
) {}
