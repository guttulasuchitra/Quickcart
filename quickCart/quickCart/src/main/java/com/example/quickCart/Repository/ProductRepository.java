package com.example.quickCart.Repository;

import java.util.List;
import java.util.Optional;

import com.example.quickCart.Entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    // Retrieve a product while acquiring a database write lock
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        SELECT p FROM Product p
        WHERE
            (LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
             OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
            AND (:maxPrice IS NULL OR p.price <= :maxPrice)
            AND (:availableOnly = false OR p.stockQuantity > 0)
        ORDER BY p.price ASC
        """)
    List<Product> searchProducts(
            @Param("keyword") String keyword,
            @Param("maxPrice") Double maxPrice,
            @Param("availableOnly") boolean availableOnly
    );
}
