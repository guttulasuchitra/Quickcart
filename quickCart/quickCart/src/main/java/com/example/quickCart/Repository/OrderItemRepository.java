package com.example.quickCart.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.quickCart.Entity.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    boolean existsByProductId(Long productId);

    List<OrderItem> findByOrderId(Long orderId);
}
