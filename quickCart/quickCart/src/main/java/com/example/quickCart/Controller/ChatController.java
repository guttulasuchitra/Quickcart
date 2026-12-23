package com.example.quickCart.Controller;

import com.example.quickCart.Service.QuickCartAiService;
import com.example.quickCart.dto.ChatRequest;
import com.example.quickCart.dto.ChatResponse;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final QuickCartAiService aiService;

    public ChatController(QuickCartAiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(
            @Valid @RequestBody ChatRequest request) {

        String reply = aiService.chat(request.message());

        return ResponseEntity.ok(new ChatResponse(reply));
    }
}
