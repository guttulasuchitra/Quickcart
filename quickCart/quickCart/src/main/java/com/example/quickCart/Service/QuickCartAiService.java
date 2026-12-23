package com.example.quickCart.Service;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.annotation.JsonClassDescription;
import com.fasterxml.jackson.annotation.JsonPropertyDescription;
import com.fasterxml.jackson.annotation.JsonTypeName;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.openai.client.OpenAIClient;
import com.openai.models.chat.completions.ChatCompletion;
import com.openai.models.chat.completions.ChatCompletionCreateParams;
import com.openai.models.chat.completions.ChatCompletionMessage;
import com.openai.models.chat.completions.ChatCompletionMessageFunctionToolCall;
import com.openai.models.chat.completions.ChatCompletionMessageToolCall;
import com.openai.models.chat.completions.ChatCompletionToolMessageParam;

import com.example.quickCart.Entity.Product;

@Service
public class QuickCartAiService {

    private final OpenAIClient openAIClient;
    private final productService productService;
    private final String model;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public QuickCartAiService(
            OpenAIClient openAIClient,
            productService productService,
            @Value("${openai.model:gemini-3.5-flash-lite}") String model) {
        this.openAIClient = openAIClient;
        this.productService = productService;
        this.model = model;
    }

    @JsonTypeName("search_products")
    @JsonClassDescription(
            "Search QuickCart products using a keyword, maximum price and availability.")
    public static class SearchProductsArgs {

        @JsonPropertyDescription(
                "Product keyword, such as speaker, phone, watch or laptop.")
        public String keyword;

        @JsonPropertyDescription(
                "Maximum product price. Use null if the customer did not specify a budget.")
        public Double maxPrice;

        @JsonPropertyDescription(
                "Whether to return only products currently in stock.")
        public Boolean availableOnly;
    }

    public String chat(String customerMessage) {
        String systemPrompt = """
                You are QuickCart's shopping assistant.

                Help customers find products using the search_products function.

                When a customer asks about products, prices, budgets or availability,
                use the function to retrieve actual product information.

                Never invent product names, prices or stock quantities.

                If no matching products are found, tell the customer politely.

                Keep answers clear and concise.
                """;

        ChatCompletionCreateParams.Builder builder = ChatCompletionCreateParams.builder()
                .model(model)
                .addSystemMessage(systemPrompt)
                .addUserMessage(customerMessage)
                .addTool(SearchProductsArgs.class);

        ChatCompletion completion = openAIClient.chat().completions().create(builder.build());
        ChatCompletionMessage assistantMessage =
                completion.choicesOrThrow().get(0).messageOrThrow();

        List<ChatCompletionMessageToolCall> toolCalls = assistantMessage.toolCalls().orElse(List.of());
        if (toolCalls.isEmpty()) {
            return assistantMessage.content().orElse("");
        }

        builder.addMessage(assistantMessage);

        for (ChatCompletionMessageToolCall toolCall : toolCalls) {
            ChatCompletionMessageFunctionToolCall fnCall = toolCall.asFunction();
            var fn = fnCall.functionOrThrow();
            String functionName = fn.nameOrThrow();

            if (!"search_products".equals(functionName)) {
                throw new IllegalArgumentException("Unknown AI function: " + functionName);
            }

            SearchProductsArgs args = fn.arguments(SearchProductsArgs.class);

            if (args.keyword == null || args.keyword.isBlank()) {
                throw new IllegalArgumentException("Product search keyword is required.");
            }

            boolean availableOnly = args.availableOnly == null || args.availableOnly;

            List<Product> products = productService.searchProducts(
                    args.keyword.trim(),
                    args.maxPrice,
                    availableOnly);

            try {
                String json = objectMapper.writeValueAsString(products);
                builder.addMessage(ChatCompletionToolMessageParam.builder()
                        .toolCallId(fnCall.idOrThrow())
                        .content(json)
                        .build());
            } catch (Exception e) {
                throw new RuntimeException("Failed to serialize product search results", e);
            }
        }

        ChatCompletion finalCompletion = openAIClient.chat().completions().create(builder.build());
        return finalCompletion.choicesOrThrow().get(0).messageOrThrow().content().orElse("");
    }
}
