package com.example.quickCart.Service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import com.example.quickCart.Entity.OrderStatus;
import com.example.quickCart.event.OrderStatusChangedEvent;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.quickCart.Entity.Cart;
import com.example.quickCart.Entity.CartItem;
import com.example.quickCart.Entity.Order;
import com.example.quickCart.Entity.OrderItem;
import com.example.quickCart.Entity.Product;
import com.example.quickCart.Entity.Role;
import com.example.quickCart.Entity.User;
import com.example.quickCart.Repository.CartRepository;
import com.example.quickCart.Repository.OrderRepository;
import com.example.quickCart.Repository.ProductRepository;
import com.example.quickCart.Repository.UserRepository;
import com.example.quickCart.dto.OrderItemResponse;
import com.example.quickCart.dto.OrderResponse;

@Service
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher eventPublisher;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            EntityManager entityManager,
            ApplicationEventPublisher eventPublisher) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.entityManager = entityManager;
        this.eventPublisher = eventPublisher;
    }

    // Find customer using authenticated email
    private User getCustomer(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can place orders");
        }

        return user;
    }

    // Convert Order entity into OrderResponse DTO
    private OrderResponse toOrderResponse(Order order) {
        List<OrderItemResponse> itemResponses =
                order.getItems().stream()
                        .map(item -> new OrderItemResponse(
                                item.getProductId(),
                                item.getProductName(),
                                item.getUnitPrice(),
                                item.getQuantity(),
                                item.getSubtotal()))
                        .toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderDate(),
                order.getStatus(),
                order.getTotalAmount(),
                itemResponses);
    }

    // PLACE ORDER
    public OrderResponse placeOrder(String email) {
        // Step 1: Identify authenticated customer
        User user = getCustomer(email);

        // Step 2: Retrieve locked customer's cart
        Cart cart = cartRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Shopping cart not found"));

        // Step 3: Validate cart
        if (cart.getItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot place an order with an empty cart");
        }

        // Step 3A: Check for an existing order awaiting payment or payment retry
        Order existingOrder = orderRepository
                .findFirstByUserIdAndStatusInOrderByOrderDateDesc(
                        user.getId(),
                        List.of(
                                OrderStatus.PENDING_PAYMENT,
                                OrderStatus.PAYMENT_FAILED))
                .orElse(null);

        if (existingOrder != null) {
            return toOrderResponse(existingOrder);
        }

        // Step 4: Create a new order
        Order order = new Order(user);

        // Step 5: Lock products, validate stock and deduct inventory
        for (CartItem cartItem : cart.getItems()) {
            Long productId = cartItem.getProduct().getId();
            int quantity = cartItem.getQuantity();

            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Product not found: " + productId));

            // Refresh the entity from the database while holding the write lock
            // to avoid using stale stock already loaded through the cart.
            entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);

            if (product.getStockQuantity() < quantity) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Insufficient stock for " + product.getName()
                                + ". Available: " + product.getStockQuantity()
                                + ", Requested: " + quantity);
            }

            // DO NOT deduct stock here.
            // Inventory will be deducted after successful payment verification.

            BigDecimal unitPrice = BigDecimal.valueOf(product.getPrice());
            OrderItem orderItem = new OrderItem(
                    product.getId(),
                    product.getName(),
                    unitPrice,
                    quantity);

            order.addItem(orderItem);
        }

        // Step 6: Calculate order total
        order.calculateTotal();

        // Step 7: Save pending-payment order and order items
        Order savedOrder = orderRepository.save(order);

        // Do not clear the cart yet; it will be cleared after payment verification.

        // Step 8: Convert saved entity into response DTO
        return toOrderResponse(savedOrder);
    }

    // GET CUSTOMER ORDER HISTORY
    @Transactional(readOnly = true)
    public List<OrderResponse> getCustomerOrders(String email) {
        User user = getCustomer(email);

        return orderRepository
                .findByUserIdOrderByOrderDateDesc(user.getId())
                .stream()
                .map(this::toOrderResponse)
                .toList();
    }

    // GET INDIVIDUAL CUSTOMER ORDER
    @Transactional(readOnly = true)
    public OrderResponse getCustomerOrder(
            String email,
            Long orderId) {
        User user = getCustomer(email);

        Order order = orderRepository
                .findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"));

        return toOrderResponse(order);
    }

    // ADMIN: GET ALL ORDERS
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAll()
                .stream()
                .sorted((a, b) ->
                        b.getOrderDate().compareTo(a.getOrderDate()))
                .map(this::toOrderResponse)
                .toList();
    }

    // ADMIN: GET ANY ORDER BY ID
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"));

        return toOrderResponse(order);
    }

    // ADMIN: UPDATE ORDER STATUS
    public OrderResponse updateOrderStatus(
            Long orderId,
            OrderStatus newStatus) {

        if (newStatus == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order status is required");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"));

        OrderStatus currentStatus = order.getStatus();

        // Payment confirmation must happen only through
        // the verified payment-processing workflow.
        if (currentStatus == OrderStatus.PENDING_PAYMENT
                && newStatus == OrderStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Pending payment orders can only be confirmed after payment verification");
        }

        if (!isValidTransition(currentStatus, newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid order status transition: "
                            + currentStatus + " -> " + newStatus);
        }

        // Restore inventory when a committed order is cancelled
        if (newStatus == OrderStatus.CANCELLED && order.isInventoryDeducted()) {
            List<OrderItem> orderedItems = order.getItems().stream()
                    .sorted(Comparator.comparing(OrderItem::getProductId))
                    .toList();

            for (OrderItem item : orderedItems) {
                Long productId = item.getProductId();

                Product product = productRepository.findByIdForUpdate(productId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Product not found while restoring stock: " + productId));

                entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);

                product.setStockQuantity(product.getStockQuantity() + item.getQuantity());
            }
            order.setInventoryDeducted(false);
        }

        order.setStatus(newStatus);

        Order updatedOrder = orderRepository.save(order);

        eventPublisher.publishEvent(
                new OrderStatusChangedEvent(
                        updatedOrder.getId(),
                        updatedOrder.getUser().getId(),
                        updatedOrder.getStatus()));

        return toOrderResponse(updatedOrder);
    }

    // Validate allowed order status transitions
    private boolean isValidTransition(
            OrderStatus current,
            OrderStatus next) {

        return switch (current) {
            case PENDING_PAYMENT ->
                    next == OrderStatus.PAYMENT_FAILED
                            || next == OrderStatus.CONFIRMED
                            || next == OrderStatus.CANCELLED;

            case PAYMENT_FAILED ->
                    next == OrderStatus.PENDING_PAYMENT
                            || next == OrderStatus.CANCELLED;

            case PLACED ->
                    Set.of(
                            OrderStatus.CONFIRMED,
                            OrderStatus.CANCELLED
                    ).contains(next);

            case CONFIRMED ->
                    Set.of(
                            OrderStatus.SHIPPED,
                            OrderStatus.CANCELLED
                    ).contains(next);

            case SHIPPED ->
                    next == OrderStatus.DELIVERED;

            case DELIVERED, CANCELLED -> false;
        };
    }
}
