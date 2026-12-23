package com.example.quickCart.Repository;

import com.example.quickCart.Entity.CustomerPushToken;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerPushTokenRepository extends JpaRepository<CustomerPushToken, Long> {
    List<CustomerPushToken> findAllByUser_IdAndActiveTrue(Long userId);
    Optional<CustomerPushToken> findByExpoPushToken(String expoPushToken);
    Optional<CustomerPushToken> findByIdAndUser_Id(Long id, Long userId);
}
