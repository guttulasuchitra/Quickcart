package com.example.quickCart.Controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.quickCart.Service.CartService;
import com.example.quickCart.dto.AddToCartRequest;
import com.example.quickCart.dto.CartResponse;
import com.example.quickCart.dto.UpdateCartItemRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartResponse getCart(Authentication authentication) {

        return cartService.getCart(authentication.getName());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.OK)
    public CartResponse addItem(
            Authentication authentication,
            @Valid @RequestBody AddToCartRequest request) {

        return cartService.addItem(
                authentication.getName(),
                request.productId(),
                request.quantity()
        );
    }

    @PutMapping("/items/{itemId}")
    public CartResponse updateItem(
            Authentication authentication,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateCartItemRequest request) {

        return cartService.updateItem(
                authentication.getName(),
                itemId,
                request.quantity()
        );
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse removeItem(
            Authentication authentication,
            @PathVariable Long itemId) {

        return cartService.removeItem(
                authentication.getName(), itemId);
    }

    @DeleteMapping
    public CartResponse clearCart(Authentication authentication) {

        return cartService.clearCart(authentication.getName());
    }
}
