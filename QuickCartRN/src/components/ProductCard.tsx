import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Product } from "../types/product";

type ProductCardProps = {
  product: Product;
  showAddToCart: boolean;
  disabled?: boolean;
  atLimit?: boolean;
  onAddToCart: (product: Product) => void;
};

export default function ProductCard({
  product,
  showAddToCart,
  disabled,
  atLimit,
  onAddToCart,
}: ProductCardProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const outOfStock = product.stockQuantity <= 0;
  const blocked = Boolean(outOfStock || disabled || atLimit);

  const imageSource =
    product.imageUrl && failedUrl !== product.imageUrl
      ? product.imageUrl
      : product.imageData
        ? `data:image/png;base64,${product.imageData}`
        : null;

  const buttonLabel = outOfStock
    ? "Unavailable"
    : atLimit
      ? "Stock limit reached"
      : "Add to Cart";

  return (
    <View style={styles.card}>
      <View style={styles.imageContainer}>
        {imageSource ? (
          <Image
            source={{ uri: imageSource }}
            style={styles.image}
            resizeMode="contain"
            onError={() => setFailedUrl(product.imageUrl ?? null)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}

        <View
          style={[
            styles.stockBadge,
            outOfStock ? styles.stockBadgeOut : styles.stockBadgeIn,
          ]}
        >
          <Text
            style={[
              styles.stockBadgeText,
              outOfStock ? styles.stockTextOut : styles.stockTextIn,
            ]}
          >
            {outOfStock ? "Out of Stock" : `In Stock · ${product.stockQuantity}`}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.price}>₹{product.price.toFixed(2)}</Text>
        </View>

        {showAddToCart && (
          <Pressable
            style={({ pressed }) => [
              styles.button,
              blocked && styles.buttonDisabled,
              pressed && !blocked && styles.buttonPressed,
            ]}
            onPress={() => onAddToCart(product)}
            disabled={blocked}
            accessibilityRole="button"
            accessibilityState={{ disabled: blocked }}
          >
            <Text
              style={[
                styles.buttonText,
                blocked && styles.buttonTextDisabled,
              ]}
            >
              {buttonLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    overflow: "hidden",
  },
  imageContainer: {
    backgroundColor: "#f8fafc",
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  image: {
    width: "100%",
    height: 150,
  },
  placeholder: {
    width: "100%",
    height: 150,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "500",
  },
  stockBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  stockBadgeIn: {
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
  },
  stockBadgeOut: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
  },
  stockBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  stockTextIn: {
    color: "#047857",
  },
  stockTextOut: {
    color: "#b91c1c",
  },
  content: {
    padding: 14,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    lineHeight: 22,
  },
  price: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0f766e",
  },
  button: {
    marginTop: 14,
    backgroundColor: "#0f766e",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  buttonTextDisabled: {
    color: "#64748b",
  },
});
