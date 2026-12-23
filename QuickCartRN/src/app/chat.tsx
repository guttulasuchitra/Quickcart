import type { ComponentRef } from "react";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { sendChatMessage } from "../services/chatService";

type ChatMessage = {
  id: string;
  text: string;
  sender: "USER" | "AI";
  imageUrl?: string;
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      text: "Hello! Welcome to QuickCart AI. 👋\n\nI can help you find products, check prices and availability, and compare products.\n\nWhat are you looking for today?",
      sender: "AI",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Reference to the chat ScrollView for automatic scrolling.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Prevent multiple requests from being sent simultaneously.
  const sendingRef = useRef(false);

  // Extract the product image from the AI Markdown response.
  function parseAIResponse(reply: string): {
    text: string;
    imageUrl?: string;
  } {
    const imageMatch = reply.match(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/);

    const imageUrl = imageMatch?.[1];

    const text = reply
      .replace(/!\[[^\]]*\]\(https?:\/\/[^)\s]+\)/g, "")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`(.*?)`/g, "$1")
      .trim();

    return {
      text,
      imageUrl,
    };
  }

  // Send a message to the backend AI service.
  async function handleSend() {
    const message = input.trim();

    if (!message || sendingRef.current) {
      return;
    }
    sendingRef.current = true;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      text: message,
      sender: "USER",
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await sendChatMessage(message);

      const parsed = parseAIResponse(response.reply);

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        text: parsed.text,
        sender: "AI",
        imageUrl: parsed.imageUrl,
      };

      setMessages((previous) => [...previous, aiMessage]);
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to contact QuickCart AI.";

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          text: `Sorry, I couldn't process your request.\n${errorMessage}`,
          sender: "AI",
        },
      ]);
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Chat header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🤖 QuickCart AI Assistant</Text>

        <Text style={styles.headerSubtitle}>
          Your personal shopping assistant
        </Text>
      </View>

      {/* Chat messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: true });
        }}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageRow,
              message.sender === "USER" ? styles.userRow : styles.aiRow,
            ]}
          >
            <View
              style={[
                styles.messageBubble,
                message.sender === "USER" ? styles.userBubble : styles.aiBubble,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  message.sender === "USER" ? styles.userText : styles.aiText,
                ]}
              >
                {message.text}
              </Text>

              {message.imageUrl && (
                <Image
                  source={{ uri: message.imageUrl }}
                  style={styles.productImage}
                  resizeMode="contain"
                />
              )}
            </View>
          </View>
        ))}

        {loading && (
          <View style={styles.aiRow}>
            <View style={styles.loadingBubble}>
              <ActivityIndicator size="small" color="#00796b" />
              <Text style={styles.loadingText}>
                QuickCart AI is thinking...
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Message input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={input}
          onChangeText={setInput}
          placeholder="Ask me about products..."
          placeholderTextColor="#888888"
          multiline
          maxLength={1000}
          editable={!loading}
          onSubmitEditing={handleSend}
        />

        <Pressable
          style={[
            styles.sendButton,
            (!input.trim() || loading) && styles.disabledButton,
          ]}
          onPress={handleSend}
          disabled={!input.trim() || loading}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },

  header: {
    backgroundColor: "#00796b",
    padding: 18,
    alignItems: "center",
  },

  headerTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
  },

  headerSubtitle: {
    color: "#d9f5ef",
    fontSize: 13,
    marginTop: 5,
  },

  chatArea: {
    flex: 1,
  },

  chatContent: {
    padding: 12,
    paddingBottom: 20,
  },

  messageRow: {
    width: "100%",
    marginVertical: 6,
  },

  userRow: {
    alignItems: "flex-end",
  },

  aiRow: {
    alignItems: "flex-start",
  },

  messageBubble: {
    maxWidth: "88%",
    padding: 12,
    borderRadius: 14,
  },

  userBubble: {
    backgroundColor: "#00796b",
    borderBottomRightRadius: 3,
  },

  aiBubble: {
    backgroundColor: "#ffffff",
    borderBottomLeftRadius: 3,
    elevation: 2,
  },

  messageText: {
    fontSize: 15,
    lineHeight: 23,
  },

  userText: {
    color: "#ffffff",
  },

  aiText: {
    color: "#333333",
  },

  productImage: {
    width: 220,
    height: 160,
    marginTop: 12,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },

  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },

  loadingText: {
    color: "#666666",
    fontSize: 13,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#dddddd",
    gap: 8,
  },

  textInput: {
    flex: 1,
    minHeight: 45,
    maxHeight: 100,
    backgroundColor: "#f3f3f3",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#333333",
  },

  sendButton: {
    backgroundColor: "#00796b",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 10,
  },

  disabledButton: {
    opacity: 0.45,
  },

  sendButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
