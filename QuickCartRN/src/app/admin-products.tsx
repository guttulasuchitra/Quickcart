import { useCallback, useContext, useState } from "react";

import {
  ActivityIndicator,

  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import {
  getProducts,
  deleteProduct,
} from "../services/productService";

import { useAdminError } from "../hooks/useAdminRequest";
import { SessionContext } from "../services/session";
import { removeSession } from "../services/tokenService";
import type { Product } from "../types/product";

export default function AdminProductsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { setRole } = useContext(SessionContext);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await removeSession();
      setRole(null);
    } catch {
      setLoggingOut(false);
      setError("Logout failed. Please try again.");
    }
  }

  const describeError = useAdminError();
  const [pending, setPending] = useState<number | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  // Load products whenever this screen becomes active
  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setPending(null);
      setNotice("");
      setError(null);

      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      setError(await describeError(err));
    } finally {
      setLoading(false);
    }
  }, [describeError]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts]),
  );

  async function handleDelete(id: number) {
    try {
      setDeletingId(id);
      setNotice("");

      await deleteProduct(id);

      setProducts((currentProducts) =>
        currentProducts.filter((product) => product.id !== id),
      );

      setPending(null);
      setNotice("Product deleted successfully.");
    } catch (err) {
      setFailure(await describeError(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Product Management</Text>
          <Text style={styles.subtitle}>
            Administrator Dashboard
          </Text>
        </View>

        <Pressable accessibilityRole="button" style={styles.refreshButton}
          onPress={() => router.dismissTo("/products")}>
          <Text style={styles.buttonText}>Admin Home</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.refreshButton}
          onPress={() => router.push("/analytics")}>
          <Text style={styles.buttonText}>Analytics 📊</Text>
        </Pressable>
        <Pressable accessibilityRole="button"
          style={styles.refreshButton}
          onPress={loadProducts}
          disabled={loading || deletingId !== null}
        >
          <Text style={styles.buttonText}>Refresh</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={[styles.refreshButton, styles.logoutButton]}
          disabled={loggingOut || deletingId !== null} onPress={logout}>
          <Text style={styles.buttonText}>Logout</Text>
        </Pressable>
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          Total Products: {products.length}
        </Text>
      </View>

      <Pressable accessibilityRole="button"
        style={styles.addButton}
        onPress={() => router.push("/admin-add-product")}
      >
        <Text style={styles.buttonText}>
          + Add New Product
        </Text>
      </Pressable>

      {!!notice && <Text accessibilityLiveRegion="polite" style={styles.summaryText}>{notice}</Text>}
      {loading ? (
        <ActivityIndicator
          size="large"
          color="#00796b"
          style={styles.loader}
        />
      ) : error ? (
        <View>
          <Text style={styles.error}>{error}</Text>

          <Pressable accessibilityRole="button"
            style={styles.retryButton}
            onPress={loadProducts}
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : products.length === 0 ? (
        <Text style={styles.emptyText}>
          No products found.
        </Text>
      ) : (
        products.map((product) => (
          <View key={product.id} style={styles.productCard}>
            {product.imageUrl ? (
              <Image
                source={{ uri: product.imageUrl }}
                style={styles.productImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text>No Image</Text>
              </View>
            )}

            <View style={styles.productInfo}>
              <Text style={styles.productName}>
                {product.name}
              </Text>

              <Text style={styles.productDetail}>
                Product ID: {product.id}
              </Text>

              <Text style={styles.price}>
                ₹{product.price.toFixed(2)}
              </Text>

              <Text style={styles.productDetail}>
                Stock: {product.stockQuantity}
              </Text>

              <Text style={styles.description}>
                {product.description}
              </Text>


              {pending === product.id && (
                <View>
                  <Text>Delete {product.name}?</Text>
                  {failure && <Text accessibilityRole="alert" style={styles.error}>{failure}</Text>}
                </View>
              )}
              <View style={styles.actions}>
                <Pressable accessibilityRole="button"
                  style={styles.editButton}
                  disabled={deletingId !== null}
                  onPress={() => {
                    if (pending === product.id) setPending(null);
                    else router.push({
                      pathname: "/admin-edit-product",
                      params: { productId: String(product.id) },
                    });
                  }}
                >
                  <Text style={styles.buttonText}>
                    {pending === product.id ? "Cancel" : "Edit"}
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="button"
                  style={[styles.deleteButton, deletingId !== null && styles.disabledButton]}
                  disabled={deletingId !== null}
                  onPress={() => {
                    setFailure(null);
                    setNotice("");
                    if (pending === product.id) void handleDelete(product.id);
                    else setPending(product.id);
                  }}
                >
                  <Text style={styles.buttonText}>
                    {deletingId === product.id ? "Deleting..." : pending === product.id ? "Confirm Delete" : "Delete"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  logoutButton: { backgroundColor: "#d32f2f" },
  header: {
    flexWrap: "wrap",
    gap: 8,
    backgroundColor: "#ffffff",
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  subtitle: {
    color: "#666666",
    marginTop: 4,
  },
  summary: {
    backgroundColor: "#ffffff",
    padding: 16,
    margin: 10,
    borderRadius: 8,
  },
  summaryText: {
    fontSize: 18,
    fontWeight: "bold",
  },
  addButton: {
    backgroundColor: "#00796b",
    padding: 14,
    marginHorizontal: 10,
    marginBottom: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  refreshButton: {
    backgroundColor: "#455a64",
    padding: 10,
    borderRadius: 6,
  },
  productCard: {
    backgroundColor: "#ffffff",
    margin: 10,
    padding: 14,
    borderRadius: 10,
    elevation: 2,
  },
  productImage: {
    width: "100%",
    height: 150,
  },
  imagePlaceholder: {
    height: 120,
    backgroundColor: "#eeeeee",
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    marginTop: 10,
  },
  productName: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#333333",
  },
  productDetail: {
    fontSize: 14,
    color: "#666666",
    marginTop: 5,
  },
  price: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#00796b",
    marginTop: 7,
  },
  description: {
    fontSize: 14,
    color: "#555555",
    marginTop: 7,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  editButton: {
    flex: 1,
    backgroundColor: "#1976d2",
    padding: 11,
    borderRadius: 6,
    alignItems: "center",
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#d32f2f",
    padding: 11,
    borderRadius: 6,
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  loader: {
    margin: 30,
  },
  error: {
    color: "#d32f2f",
    padding: 16,
  },
  retryButton: {
    backgroundColor: "#455a64",
    padding: 12,
    margin: 10,
    borderRadius: 6,
    alignItems: "center",
  },
  emptyText: {
    padding: 20,
    textAlign: "center",
    color: "#777777",
  },
});
