package com.example.quickCart.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.quickCart.Entity.Cart;
import com.example.quickCart.Entity.Order;
import com.example.quickCart.Entity.OrderItem;
import com.example.quickCart.Entity.OrderStatus;
import com.example.quickCart.Entity.Payment;
import com.example.quickCart.Entity.PaymentStatus;
import com.example.quickCart.Entity.Product;
import com.example.quickCart.Entity.Role;
import com.example.quickCart.Entity.User;
import com.example.quickCart.Repository.CartRepository;
import com.example.quickCart.Repository.OrderRepository;
import com.example.quickCart.Repository.PaymentRepository;
import com.example.quickCart.Repository.ProductRepository;
import com.example.quickCart.Repository.UserRepository;
import com.example.quickCart.event.OrderStatusChangedEvent;

@Service
public class PaymentAttemptService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher eventPublisher;

    public PaymentAttemptService(
            PaymentRepository paymentRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            CartRepository cartRepository,
            ProductRepository productRepository,
            EntityManager entityManager,
            ApplicationEventPublisher eventPublisher) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.entityManager = entityManager;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Reservation reservePaymentAttempt(String email, Long orderId) {
        User user = getCustomer(email);

        Order order = orderRepository
                .findByIdAndUserIdForUpdate(orderId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"));

        if (order.getStatus() != OrderStatus.PENDING_PAYMENT
                && order.getStatus() != OrderStatus.PAYMENT_FAILED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is not eligible for payment");
        }

        BigDecimal orderAmount = order.getTotalAmount();
        if (orderAmount == null || orderAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid order amount");
        }

        final long amountInPaise;
        try {
            amountInPaise = orderAmount.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid payment amount precision or range");
        }

        List<Payment> attempts = paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId);

        if (!attempts.isEmpty()) {
            Payment latest = attempts.get(0);

            if (latest.getStatus() == PaymentStatus.INITIATING) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A payment attempt is already being initiated. Please try again later.");
            }

            if (latest.getStatus() == PaymentStatus.CREATED) {
                if (latest.getRazorpayOrderId() == null) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Previous payment attempt requires reconciliation");
                }
                return new Reservation(
                        order.getId(),
                        latest.getId(),
                        latest.getAmount(),
                        amountInPaise,
                        latest.getCurrency(),
                        latest.getAttemptNumber(),
                        latest.getRazorpayOrderId(),
                        false);
            }

            if (latest.getStatus() == PaymentStatus.VERIFIED) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This order already has a verified payment");
            }
        }

        int attemptNumber = attempts.size() + 1;

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(orderAmount);
        payment.setCurrency("INR");
        payment.setStatus(PaymentStatus.INITIATING);
        payment.setAttemptNumber(attemptNumber);

        Payment savedPayment = paymentRepository.save(payment);

        // Reopen failed order when a new retry attempt is reserved
        if (order.getStatus() == OrderStatus.PAYMENT_FAILED) {
            order.setStatus(OrderStatus.PENDING_PAYMENT);
            orderRepository.save(order);
        }

        return new Reservation(
                order.getId(),
                savedPayment.getId(),
                orderAmount,
                amountInPaise,
                "INR",
                attemptNumber,
                null,
                true);
    }

    @Transactional
    public void completePaymentAttempt(Long paymentId, String razorpayOrderId) {
        if (razorpayOrderId == null || razorpayOrderId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid Razorpay order reference");
        }

        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment attempt not found"));

        if (payment.getStatus() != PaymentStatus.INITIATING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment attempt is no longer being initiated");
        }

        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setStatus(PaymentStatus.CREATED);

        paymentRepository.save(payment);
    }

    @Transactional(readOnly = true)
    public String getExpectedRazorpayOrderId(String email, Long paymentId) {
        User user = getCustomer(email);

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"));

        if (!payment.getOrder().getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Payment does not belong to this customer");
        }

        if (payment.getStatus() != PaymentStatus.CREATED
                && payment.getStatus() != PaymentStatus.VERIFIED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment attempt is not eligible for verification");
        }

        if (payment.getRazorpayOrderId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Razorpay order reference is missing");
        }

        return payment.getRazorpayOrderId();
    }

    @Transactional
    public Long confirmCapturedPayment(
            String email,
            Long paymentId,
            String razorpayOrderId,
            String razorpayPaymentId,
            long amountInPaise,
            String currency) {

        User user = getCustomer(email);

        Payment initialPayment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"));

        Long orderId = initialPayment.getOrder().getId();

        // Lock order first
        Order order = orderRepository
                .findByIdAndUserIdForUpdate(orderId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"));

        // Lock payment record
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"));

        if (!payment.getOrder().getId().equals(order.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment does not belong to this order");
        }

        if (!razorpayOrderId.equals(payment.getRazorpayOrderId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Razorpay order ID mismatch");
        }

        // Idempotency: duplicate successful callback
        if (payment.getStatus() == PaymentStatus.VERIFIED) {
            if (razorpayPaymentId.equals(payment.getRazorpayPaymentId())
                    && order.getStatus() == OrderStatus.CONFIRMED
                    && order.isInventoryDeducted()) {
                return order.getId();
            }
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment has already been processed");
        }

        if (payment.getStatus() != PaymentStatus.CREATED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment attempt is not eligible for confirmation");
        }

        Payment existingPayment = paymentRepository
                .findByRazorpayPaymentId(razorpayPaymentId)
                .orElse(null);

        if (existingPayment != null && !existingPayment.getId().equals(payment.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Razorpay payment ID has already been processed");
        }

        final long expectedAmountInPaise;
        try {
            expectedAmountInPaise = payment.getAmount().movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Stored payment amount is invalid");
        }

        if (expectedAmountInPaise != amountInPaise
                || !payment.getCurrency().equalsIgnoreCase(currency)
                || order.getTotalAmount().compareTo(payment.getAmount()) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment amount or currency mismatch");
        }

        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is not awaiting payment");
        }

        Cart cart = cartRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer cart not found"));

        List<OrderItem> orderedItems = order.getItems()
                .stream()
                .sorted(Comparator.comparing(OrderItem::getProductId))
                .toList();

        if (orderedItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order contains no items");
        }

        List<Product> lockedProducts = new ArrayList<>();
        for (OrderItem item : orderedItems) {
            Product product = productRepository
                    .findByIdForUpdate(item.getProductId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Product no longer exists: " + item.getProductId()));

            entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);

            if (product.getStockQuantity() < item.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Insufficient stock for " + item.getProductName()
                                + ". Payment was captured. Refund handling is required.");
            }

            lockedProducts.add(product);
        }

        for (int i = 0; i < orderedItems.size(); i++) {
            OrderItem item = orderedItems.get(i);
            Product product = lockedProducts.get(i);
            product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
        }

        order.setInventoryDeducted(true);

        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setStatus(PaymentStatus.VERIFIED);
        payment.setFailureReason(null);

        order.setStatus(OrderStatus.CONFIRMED);

        cart.getItems().clear();

        eventPublisher.publishEvent(
                new OrderStatusChangedEvent(
                        order.getId(),
                        user.getId(),
                        OrderStatus.CONFIRMED));

        return order.getId();
    }

    private User getCustomer(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can access payment operations");
        }

        return user;
    }

    public record Reservation(
            Long orderId,
            Long paymentId,
            BigDecimal amount,
            long amountInPaise,
            String currency,
            Integer attemptNumber,
            String razorpayOrderId,
            boolean requiresRazorpayCreation) {
    }
}
