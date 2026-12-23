package com.example.quickCart.config;

import com.openai.client.OpenAIClient;
import com.openai.client.okhttp.OpenAIOkHttpClient;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenAIConfig {

    @Bean
    public OpenAIClient openAIClient(
            @Value("${openai.api-key:}") String apiKey,
            @Value("${openai.base-url:}") String baseUrl) {
        OpenAIOkHttpClient.Builder builder = OpenAIOkHttpClient.builder();
        if (apiKey != null && !apiKey.isBlank()) {
            builder.apiKey(apiKey.trim());
        } else {
            return OpenAIOkHttpClient.fromEnv();
        }
        if (baseUrl != null && !baseUrl.isBlank()) {
            builder.baseUrl(baseUrl.trim());
        }
        return builder.build();
    }
}
