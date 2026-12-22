package com.example.quickCart.dto;

import jakarta.validation.constraints.Positive;

public record UpdateCartItemRequest(
        @Positive int quantity
) {}
