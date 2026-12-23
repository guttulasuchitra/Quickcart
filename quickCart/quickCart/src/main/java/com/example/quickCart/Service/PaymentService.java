package com.example.quickCart.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.json.JSONObject;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;

import com.example.quickCart.dto.PaymentOrderResponse;
import com.example.quickCart.dto.PaymentVerificationResponse;
import com.example.quickCart.dto.VerifyPaymentRequest;

@Service
public class PaymentService {

    private final RazorpayClient razorpayClient;
    private final PaymentAttemptService paymentAttemptService;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret}")
    private String razorpayKeySecret;

    public PaymentService(
            RazorpayClient razorpayClient,
            PaymentAttemptService paymentAttemptService) {
        this.razorpayClient = razorpayClient;
        this.paymentAttemptService = paymentAttemptService;
    }

    public PaymentOrderResponse createPaymentOrder(String email, Long orderId) {
        PaymentAttemptService.Reservation reservation =
                paymentAttemptService.reservePaymentAttempt(email, orderId);

        if (!reservation.requiresRazorpayCreation()) {
            return new PaymentOrderResponse(
                    reservation.orderId(),
                    reservation.paymentId(),
                    reservation.razorpayOrderId(),
                    razorpayKeyId,
                    reservation.amountInPaise(),
                    reservation.currency(),
                    reservation.attemptNumber());
        }

        JSONObject razorpayRequest = new JSONObject();
        razorpayRequest.put("amount", reservation.amountInPaise());
        razorpayRequest.put("currency", reservation.currency());
        razorpayRequest.put("receipt", "qc_" + reservation.orderId() + "_" + reservation.attemptNumber());

        JSONObject notes = new JSONObject();
        notes.put("quickcart_order_id", reservation.orderId().toString());
        notes.put("payment_attempt", String.valueOf(reservation.attemptNumber()));
        razorpayRequest.put("notes", notes);

        final String razorpayOrderId;
        try {
            com.razorpay.Order razorpayOrder = razorpayClient.orders.create(razorpayRequest);
            razorpayOrderId = razorpayOrder.get("id").toString();
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to confirm Razorpay order creation. The payment attempt requires reconciliation.",
                    ex);
        }

        paymentAttemptService.completePaymentAttempt(reservation.paymentId(), razorpayOrderId);

        return new PaymentOrderResponse(
                reservation.orderId(),
                reservation.paymentId(),
                razorpayOrderId,
                razorpayKeyId,
                reservation.amountInPaise(),
                reservation.currency(),
                reservation.attemptNumber());
    }

    public PaymentVerificationResponse verifyPayment(String email, VerifyPaymentRequest request) {
        String expectedOrderId = paymentAttemptService.getExpectedRazorpayOrderId(
                email,
                request.paymentId());

        if (!expectedOrderId.equals(request.razorpayOrderId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Razorpay order ID does not match our payment record");
        }

        // Verify Razorpay HMAC-SHA256 signature
        if (!verifyRazorpaySignature(
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Razorpay payment signature");
        }

        final com.razorpay.Payment razorpayPayment;
        try {
            razorpayPayment = razorpayClient.payments.fetch(request.razorpayPaymentId());
        } catch (RazorpayException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to retrieve payment details from Razorpay",
                    ex);
        }

        String status = String.valueOf(razorpayPayment.<Object>get("status"));
        if (!"captured".equalsIgnoreCase(status)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Razorpay payment has not been captured");
        }

        String fetchedOrderId = String.valueOf(razorpayPayment.<Object>get("order_id"));
        if (!request.razorpayOrderId().equals(fetchedOrderId)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Razorpay payment order reference mismatch");
        }

        final long amountInPaise;
        try {
            Object amountValue = razorpayPayment.<Object>get("amount");
            amountInPaise = Long.parseLong(String.valueOf(amountValue));
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid amount received from Razorpay",
                    ex);
        }

        String currency = String.valueOf(razorpayPayment.<Object>get("currency"));
        if (!"INR".equalsIgnoreCase(currency)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unsupported payment currency");
        }

        Long confirmedOrderId = paymentAttemptService.confirmCapturedPayment(
                email,
                request.paymentId(),
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                amountInPaise,
                currency);

        return new PaymentVerificationResponse(
                confirmedOrderId,
                request.paymentId(),
                "VERIFIED",
                "CONFIRMED",
                "Payment successfully verified and order confirmed");
    }

    private boolean verifyRazorpaySignature(
            String orderId,
            String paymentId,
            String signature) {
        try {
            String payload = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(
                    razorpayKeySecret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256");
            mac.init(secretKey);
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expected = HexFormat.of().formatHex(digest);
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to verify Razorpay payment signature",
                    ex);
        }
    }
}
