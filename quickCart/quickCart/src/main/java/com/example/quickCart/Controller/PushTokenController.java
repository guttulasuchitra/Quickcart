package com.example.quickCart.Controller;

import com.example.quickCart.Entity.CustomerPushToken;
import com.example.quickCart.Entity.User;
import com.example.quickCart.Repository.CustomerPushTokenRepository;
import com.example.quickCart.Repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/customers/me/push-tokens")
public class PushTokenController {

    private final CustomerPushTokenRepository pushTokens;
    private final UserRepository users;

    public PushTokenController(
            CustomerPushTokenRepository pushTokens,
            UserRepository users) {
        this.pushTokens = pushTokens;
        this.users = users;
    }

    public record RegisterPushTokenRequest(
            @NotBlank(message = "Expo push token is required")
            @Size(max = 255)
            String expoPushToken,

            @NotBlank(message = "Device platform is required")
            @Size(max = 20)
            String devicePlatform
    ) {}

    public record PushTokenResponse(
            Long id,
            String expoPushToken,
            String devicePlatform,
            boolean active
    ) {}

    private User currentUser(Authentication auth) {
        return users.findByEmail(auth.getName())
                .filter(User::isEnabled)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Sign in again"));
    }

    private PushTokenResponse toResponse(CustomerPushToken token) {
        return new PushTokenResponse(
                token.getId(),
                token.getExpoPushToken(),
                token.getDevicePlatform(),
                token.isActive());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PushTokenResponse register(
            Authentication auth,
            @Valid @RequestBody RegisterPushTokenRequest request) {
        User user = currentUser(auth);
        String normalizedToken = request.expoPushToken().trim();
        String platform = request.devicePlatform().trim().toUpperCase();

        CustomerPushToken token = pushTokens.findByExpoPushToken(normalizedToken)
                .orElseGet(CustomerPushToken::new);

        token.setUser(user);
        token.setExpoPushToken(normalizedToken);
        token.setDevicePlatform(platform);
        token.setActive(true);

        return toResponse(pushTokens.save(token));
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<PushTokenResponse> list(Authentication auth) {
        User user = currentUser(auth);
        return pushTokens.findAllByUser_IdAndActiveTrue(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @DeleteMapping("/{tokenId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deactivate(
            Authentication auth,
            @PathVariable Long tokenId) {
        User user = currentUser(auth);
        CustomerPushToken token = pushTokens.findByIdAndUser_Id(tokenId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Push token not found"));
        token.setActive(false);
        pushTokens.save(token);
    }
}
