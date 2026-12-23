package com.example.quickCart.Service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.quickCart.Entity.Cart;
import com.example.quickCart.Entity.CartItem;
import com.example.quickCart.Entity.OrderStatus;
import com.example.quickCart.Entity.Product;
import com.example.quickCart.Entity.Role;
import com.example.quickCart.Entity.User;
import com.example.quickCart.Repository.CartItemRepository;
import com.example.quickCart.Repository.CartRepository;
import com.example.quickCart.Repository.OrderRepository;
import com.example.quickCart.Repository.ProductRepository;
import com.example.quickCart.Repository.UserRepository;
import com.example.quickCart.dto.CartItemResponse;
import com.example.quickCart.dto.CartResponse;

@Service
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            OrderRepository orderRepository) {

        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    // Find customer using authenticated email
    private User getCustomer(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can access shopping carts");
        }

        return user;
    }

    // Find existing cart or create a new one
    private Cart getOrCreateCart(User user) {

        return cartRepository.findByUserId(user.getId())
                .orElseGet(() ->
                        cartRepository.save(new Cart(user)));
    }

    // Retrieve locked cart and prevent modifications during pending payment
    private Cart getCartForModification(User user) {
        getOrCreateCart(user);

        Cart cart = cartRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Shopping cart not found"));

        boolean pendingOrderExists = orderRepository
                .findFirstByUserIdAndStatusInOrderByOrderDateDesc(
                        user.getId(),
                        List.of(
                                OrderStatus.PENDING_PAYMENT,
                                OrderStatus.PAYMENT_FAILED))
                .isPresent();

        if (pendingOrderExists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your cart cannot be modified while payment is pending");
        }

        return cart;
    }

    // Convert Cart entity into CartResponse DTO
    private CartResponse toCartResponse(Cart cart) {

        List<CartItemResponse> itemResponses =
                cart.getItems().stream()
                        .map(item -> new CartItemResponse(
                                item.getId(),
                                item.getProduct().getId(),
                                item.getProduct().getName(),
                                item.getProduct().getPrice(),
                                item.getQuantity(),
                                item.getSubtotal()
                        ))
                        .toList();

        double totalAmount = itemResponses.stream()
                .mapToDouble(CartItemResponse::subtotal)
                .sum();

        int totalItems = itemResponses.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        return new CartResponse(
                cart.getId(),
                itemResponses,
                totalAmount,
                totalItems
        );
    }

    // GET CART
    public CartResponse getCart(String email) {

        User user = getCustomer(email);
        Cart cart = getOrCreateCart(user);

        return toCartResponse(cart);
    }

    // Validate requested quantity against available inventory
    private void validateStock(Product product, int requestedQuantity) {
        if (requestedQuantity > product.getStockQuantity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient stock for " + product.getName()
                            + ". Available: " + product.getStockQuantity()
                            + ", Requested: " + requestedQuantity);
        }
    }

    // ADD PRODUCT TO CART
    public CartResponse addItem(
            String email,
            Long productId,
            int quantity) {

        if (quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero");
        }

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found"));

        // Check whether product already exists in cart
        CartItem existingItem = cart.getItems().stream()
                .filter(item ->
                        item.getProduct().getId().equals(productId))
                .findFirst()
                .orElse(null);

        // Calculate the total requested quantity, including existing cart quantity
        int totalRequested = existingItem != null
                ? existingItem.getQuantity() + quantity
                : quantity;

        // Validate available stock before modifying the cart
        validateStock(product, totalRequested);

        if (existingItem != null) {
            existingItem.setQuantity(totalRequested);
        } else {
            CartItem newItem = new CartItem(product, quantity);
            cart.addItem(newItem);
        }

        cartRepository.save(cart);

        return toCartResponse(cart);
    }

    // UPDATE CART ITEM QUANTITY
    public CartResponse updateItem(
            String email,
            Long itemId,
            int quantity) {

        if (quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero");
        }

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        CartItem item = cartItemRepository
                .findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cart item not found"));

        validateStock(item.getProduct(), quantity);

        item.setQuantity(quantity);

        return toCartResponse(cart);
    }

    // REMOVE ONE ITEM FROM CART
    public CartResponse removeItem(
            String email,
            Long itemId) {

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        CartItem item = cartItemRepository
                .findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cart item not found"));

        cart.removeItem(item);

        return toCartResponse(cart);
    }

    // CLEAR ENTIRE CART
    public CartResponse clearCart(String email) {

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        cart.getItems().clear();

        return toCartResponse(cart);
    }
}
