package com.example.quickCart.Controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import com.example.quickCart.Service.OrderService;
import com.example.quickCart.dto.OrderResponse;
import com.example.quickCart.dto.PlaceOrderResponse;
import com.example.quickCart.dto.UpdateOrderStatusRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // CUSTOMER: PLACE ORDER
    @PostMapping
    public ResponseEntity<PlaceOrderResponse> placeOrder(
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getSubject();

        OrderResponse order = orderService.placeOrder(email);

        PlaceOrderResponse response = new PlaceOrderResponse(
                "Order placed successfully",
                order);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // CUSTOMER: GET ORDER HISTORY
    @GetMapping
    public ResponseEntity<List<OrderResponse>> getCustomerOrders(
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getSubject();

        List<OrderResponse> orders =
                orderService.getCustomerOrders(email);

        return ResponseEntity.ok(orders);
    }

    // CUSTOMER: GET OWN ORDER
    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getCustomerOrder(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long orderId) {

        String email = jwt.getSubject();

        OrderResponse order =
                orderService.getCustomerOrder(email, orderId);

        return ResponseEntity.ok(order);
    }

    // ADMIN: GET ALL ORDERS
    @GetMapping("/admin/all")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {

        return ResponseEntity.ok(
                orderService.getAllOrders());
    }

    // ADMIN: GET ANY ORDER
    @GetMapping("/admin/{orderId}")
    public ResponseEntity<OrderResponse> getOrderById(
            @PathVariable Long orderId) {

        return ResponseEntity.ok(
                orderService.getOrderById(orderId));
    }

    // ADMIN: UPDATE ORDER STATUS
    @PatchMapping("/admin/{orderId}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {

        return ResponseEntity.ok(
                orderService.updateOrderStatus(
                        orderId,
                        request.status()));
    }
}
