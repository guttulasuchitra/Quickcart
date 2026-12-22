package com.example.quickCart.Repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.quickCart.Entity.CartItem;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    boolean existsByProduct_Id(Long productId);

    Optional<CartItem> findByIdAndCartId(Long itemId, Long cartId);
}
