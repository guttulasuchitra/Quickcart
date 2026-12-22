package com.example.quickCart.Controller;

import com.example.quickCart.Entity.User;
import com.example.quickCart.Repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/me")
public class ProfileController {
    private final UserRepository users;

    public ProfileController(UserRepository users) {
        this.users = users;
    }

    public record Profile(Long userId, String name, String email, String phoneNumber, String role) {}
    public record Changes(@NotBlank @Size(max = 100) String name,
            @NotBlank @Pattern(regexp = "^[+]?[0-9()\\s-]{7,20}$") String phoneNumber) {}
    public record AddressBook(@NotNull @Size(max = 20) List<@NotBlank @Size(max = 400) String> addresses) {}

    private User current(Authentication auth) {
        return users.findByEmail(auth.getName()).filter(User::isEnabled)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again"));
    }

    private Profile profile(User user) {
        return new Profile(user.getId(), user.getName(), user.getEmail(),
                user.getMobileNumber(), user.getRole().name());
    }

    @GetMapping
    public Profile read(Authentication auth) {
        return profile(current(auth));
    }

    @PutMapping
    @Transactional
    public Profile update(Authentication auth, @Valid @RequestBody Changes changes) {
        User user = current(auth);
        user.setName(changes.name().trim());
        user.setMobileNumber(changes.phoneNumber().trim());
        return profile(user);
    }

    @GetMapping("/addresses")
    @Transactional(readOnly = true)
    public AddressBook addresses(Authentication auth) {
        return new AddressBook(List.copyOf(current(auth).getAddresses()));
    }

    @PutMapping("/addresses")
    @Transactional
    public AddressBook save(Authentication auth, @Valid @RequestBody AddressBook book) {
        var addresses = current(auth).getAddresses();
        addresses.clear();
        book.addresses().forEach(address -> addresses.add(address.trim()));
        return new AddressBook(List.copyOf(addresses));
    }
}