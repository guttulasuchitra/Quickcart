package com.example.quickCart.Service;

import com.example.quickCart.Entity.CustomerPushToken;
import com.example.quickCart.Repository.CustomerPushTokenRepository;
import com.example.quickCart.event.OrderStatusChangedEvent;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class OrderNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(OrderNotificationListener.class);

    private final CustomerPushTokenRepository pushTokenRepository;
    private final ExpoPushNotificationService notificationService;

    public OrderNotificationListener(
            CustomerPushTokenRepository pushTokenRepository,
            ExpoPushNotificationService notificationService) {
        this.pushTokenRepository = pushTokenRepository;
        this.notificationService = notificationService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleOrderStatusChanged(OrderStatusChangedEvent event) {
        log.info("Processing notification event for order {}", event.orderId());

        try {
            List<CustomerPushToken> tokens =
                    pushTokenRepository.findAllByUser_IdAndActiveTrue(event.customerId());

            if (tokens.isEmpty()) {
                log.info("No active push tokens for customer {}", event.customerId());
                return;
            }

            for (CustomerPushToken token : tokens) {
                notificationService.sendOrderStatusNotification(
                        token.getExpoPushToken(),
                        event.orderId(),
                        event.newStatus());
            }
        } catch (Exception exception) {
            log.error(
                    "Error processing notification for order {}: {}",
                    event.orderId(),
                    exception.getMessage(),
                    exception);
        }
    }
}
