package com.example.quickCart.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.quickCart.Entity.Order;
import com.example.quickCart.Entity.OrderStatus;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    Optional<Order> findByIdAndUserId(Long orderId, Long userId);

    Optional<Order> findFirstByUserIdAndStatusOrderByOrderDateDesc(
            Long userId,
            OrderStatus status);

    Optional<Order> findFirstByUserIdAndStatusInOrderByOrderDateDesc(
            Long userId,
            Collection<OrderStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
           SELECT o FROM Order o
           WHERE o.id = :orderId
           AND o.user.id = :userId
           """)
    Optional<Order> findByIdAndUserIdForUpdate(
            @Param("orderId") Long orderId,
            @Param("userId") Long userId);
}
