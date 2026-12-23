package com.example.quickCart.Controller;

import com.example.quickCart.Service.PaymentService;
import com.example.quickCart.dto.PaymentOrderResponse;
import com.example.quickCart.dto.PaymentVerificationResponse;
import com.example.quickCart.dto.VerifyPaymentRequest;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // CUSTOMER: CREATE OR REUSE RAZORPAY ORDER
    @PostMapping("/orders/{orderId}")
    public ResponseEntity<PaymentOrderResponse> createPaymentOrder(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long orderId) {
        String email = jwt.getSubject();
        return ResponseEntity.ok(paymentService.createPaymentOrder(email, orderId));
    }

    // CUSTOMER: VERIFY RAZORPAY PAYMENT
    @PostMapping("/verify")
    public ResponseEntity<PaymentVerificationResponse> verifyPayment(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody VerifyPaymentRequest request) {
        String email = jwt.getSubject();
        return ResponseEntity.ok(paymentService.verifyPayment(email, request));
    }
}
