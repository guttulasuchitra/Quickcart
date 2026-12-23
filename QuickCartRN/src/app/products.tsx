import WorkflowGuide from "../components/WorkflowGuide";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import ProductCard from "../components/ProductCard";
import { useShop } from "../hooks/useShop";
import { addCartItem, getCart } from "../services/cartService";
import type { Product } from "../types/product";

export default function HomeScreen() {
  const {
    role, cart, cartError, loadingCart, cartActionLoading, changeCart,
    products, loading, error, user, loggingOut, handleLogout,
  } = useShop();
  const cartItems = cart?.items ?? [];

  function handleAddToCart(product: Product) {
    if (role !== "CUSTOMER") return;
    return changeCart(() => addCartItem({ productId: product.id, quantity: 1 }));
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>QuickCart</Text>

          <Text style={{ color: "#555555", marginTop: 4 }}>
            Welcome, {user?.name ?? "Customer"}
          </Text>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          {role === "ADMIN" && <Pressable accessibilityRole="button" onPress={() => router.push("/profile")}><Text style={styles.ordersLink}>My Profile</Text></Pressable>}
          {role === "CUSTOMER" && (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={cartActionLoading || loggingOut}
                onPress={() => router.push("/cart")}
                hitSlop={6}
              >
                <Text style={styles.cartCount}>Cart: {cart?.totalItems ?? "…"} 🛒</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={loggingOut || cartActionLoading}
                onPress={() => router.push("/orders")}
              >
                <Text style={styles.ordersLink}>My Orders 📦</Text>
              </Pressable>
            </>
          )}
          {role === "ADMIN" && (
            <>
              <Pressable accessibilityRole="button" onPress={() => router.push("/admin-orders")}>
                <Text style={styles.ordersLink}>Admin Orders ⚙️</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push("/admin-products")}>
                <Text style={styles.ordersLink}>Manage Products 🛍️</Text>
              </Pressable>
            </>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={loggingOut || cartActionLoading}
            onPress={() => router.push("/analytics")}
          >
            <Text style={styles.ordersLink}>Analytics 📊</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loggingOut || cartActionLoading}
            onPress={() => router.push("/biometric-test")}
          >
            <Text style={styles.ordersLink}>Test Biometrics 🔐</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loggingOut || cartActionLoading}
            onPress={() => router.push("/notification-test")}
            hitSlop={8}
          >
            <Text style={styles.ordersLink}>Test Notifications 🔔</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loggingOut || cartActionLoading}
            onPress={handleLogout}
            style={styles.logoutButton}
          >
            <Text style={styles.buttonText}>Logout</Text>
          </Pressable>
        </View>
      </View>

      {__DEV__ && <WorkflowGuide />}

      {role === "CUSTOMER" && (
        <View style={styles.profileAddressRow}>
          <Pressable accessibilityRole="button" style={styles.navLinkButton}
            disabled={loggingOut || cartActionLoading} onPress={() => router.push("/profile")}>
            <Text style={styles.ordersLink}>My Profile 👤</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.navLinkButton}
            disabled={loggingOut || cartActionLoading} onPress={() => router.push("/addresses")}>
            <Text style={styles.ordersLink}>My Addresses 📍</Text>
          </Pressable>
        </View>
      )}

        {role === "CUSTOMER" && cartError && (
          <View style={{ padding: 16 }}>
            <Text accessibilityRole="alert" style={{ color: "#b91c1c" }}>{cartError}</Text>
            <Pressable accessibilityRole="button" onPress={() => changeCart(getCart)}>
              <Text style={styles.cartCount}>Refresh cart</Text>
            </Pressable>
          </View>
        )}
      {user?.role === "CUSTOMER" && (
        <Pressable
          style={{
            backgroundColor: "#00796b",
            marginHorizontal: 12,
            marginTop: 18,
            padding: 16,
            borderRadius: 10,
          }}
          onPress={() => router.push("/chat")}
        >
          <Text
            style={{
              color: "#ffffff",
              fontSize: 17,
              fontWeight: "bold",
              textAlign: "center",
            }}
          >
            🤖 Ask QuickCart AI
          </Text>

          <Text
            style={{
              color: "#e0f2f1",
              fontSize: 13,
              textAlign: "center",
              marginTop: 5,
            }}
          >
            Find products, compare prices and check availability
          </Text>
        </Pressable>
      )}
      <Text style={styles.sectionHeading}>Product Catalogue</Text>

      {loading ? (
        <Text style={styles.emptyCart}>Loading products...</Text>
      ) : error ? (
        <Text style={{ color: "red", padding: 16 }}>{error}</Text>
      ) : products.length === 0 ? (
        <Text style={styles.emptyCart}>No products available.</Text>
      ) : (
        products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            disabled={loadingCart || !cart || cartActionLoading || loggingOut}
            atLimit={cartItems.some(item =>
              item.productId === product.id && item.quantity >= product.stockQuantity
            )}
            showAddToCart={role === "CUSTOMER"}
            onAddToCart={handleAddToCart}
          />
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
  profileAddressRow: { flexDirection: "row", backgroundColor: "white", paddingHorizontal: 8 },
  navLinkButton: { flex: 1, minHeight: 48, alignItems: "center", paddingBottom: 10 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#ffffff",
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00695c",
  },
  cartCount: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#00796b",
  },
  ordersLink: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#00796b",
    marginTop: 8,
  },
  logoutButton: {
    backgroundColor: "#d32f2f",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    marginTop: 8,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: "bold",
    margin: 12,
  },
  emptyCart: {
    padding: 16,
    color: "#777777",
  },
  buttonText: { color: "#ffffff", fontWeight: "bold" },
});
