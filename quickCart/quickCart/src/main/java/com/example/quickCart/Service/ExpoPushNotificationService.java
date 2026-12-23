package com.example.quickCart.Service;

import com.example.quickCart.Entity.OrderStatus;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class ExpoPushNotificationService {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushNotificationService.class);

    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

    private final RestClient restClient = RestClient.create();

    public void sendOrderStatusNotification(
            String expoPushToken,
            Long orderId,
            OrderStatus status) {

        String title = "QuickCart Order Update";
        String message = "Your order #" + orderId + " is now " + status.name() + ".";

        Map<String, Object> notification = Map.of(
                "to", expoPushToken,
                "title", title,
                "body", message,
                "sound", "default",
                "channelId", "default",
                "data", Map.of(
                        "type", "ORDER_UPDATE",
                        "orderId", orderId,
                        "status", status.name()));

        try {
            String response = restClient.post()
                    .uri(EXPO_PUSH_URL)
                    .header("Accept", "application/json")
                    .body(notification)
                    .retrieve()
                    .body(String.class);

            log.info(
                    "Expo notification request completed for order {}. Response: {}",
                    orderId,
                    response);
        } catch (RestClientException exception) {
            // Notification failure must not interrupt order processing.
            log.error(
                    "Failed to send Expo notification for order {}: {}",
                    orderId,
                    exception.getMessage());
        }
    }
}
