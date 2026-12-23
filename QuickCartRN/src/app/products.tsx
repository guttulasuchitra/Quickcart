import WorkflowGuide from "../components/WorkflowGuide";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProductCard from "../components/ProductCard";
import { useShop } from "../hooks/useShop";
import { addCartItem, getCart } from "../services/cartService";
import type { Product } from "../types/product";

export default function HomeScreen() {
  const {
    role,
    cart,
    cartError,
    loadingCart,
    cartActionLoading,
    changeCart,
    products,
    loading,
    error,
    user,
    loggingOut,
    handleLogout,
  } = useShop();

  const cartItems = cart?.items ?? [];

  function handleAddToCart(product: Product) {
    if (role !== "CUSTOMER") {
      return;
    }
    return changeCart(() => addCartItem({ productId: product.id, quantity: 1 }));
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top App Bar */}
        <View style={styles.header}>
          <View style={styles.brandBlock}>
            <Text style={styles.brandTitle}>QuickCart</Text>
            <Text style={styles.welcomeText} numberOfLines={1}>
              Welcome, {user?.name ?? "Shopper"}
            </Text>
          </View>

          <View style={styles.headerRight}>
            {role === "CUSTOMER" && (
              <Pressable
                style={({ pressed }) => [
                  styles.cartPill,
                  pressed && styles.pressedOpacity,
                ]}
                onPress={() => router.push("/cart")}
                accessibilityRole="button"
              >
                <Text style={styles.cartPillText}>
                  🛒 {cart?.totalItems ?? "…"}
                </Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.logoutBtn,
                loggingOut && styles.disabledBtn,
                pressed && styles.pressedOpacity,
              ]}
              onPress={handleLogout}
              disabled={loggingOut}
              accessibilityRole="button"
            >
              <Text style={styles.logoutText}>
                {loggingOut ? "…" : "Logout"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Horizontal Quick Navigation Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickNavRow}
        >
          {role === "CUSTOMER" && (
            <>
              <Pressable
                style={styles.navChip}
                onPress={() => router.push("/orders")}
                accessibilityRole="button"
              >
                <Text style={styles.navChipText}>📦 My Orders</Text>
              </Pressable>
              <Pressable
                style={styles.navChip}
                onPress={() => router.push("/addresses")}
                accessibilityRole="button"
              >
                <Text style={styles.navChipText}>📍 Addresses</Text>
              </Pressable>
            </>
          )}

          {role === "ADMIN" && (
            <>
              <Pressable
                style={styles.navChip}
                onPress={() => router.push("/admin-orders")}
                accessibilityRole="button"
              >
                <Text style={styles.navChipText}>📋 Admin Orders</Text>
              </Pressable>
              <Pressable
                style={styles.navChip}
                onPress={() => router.push("/admin-products")}
                accessibilityRole="button"
              >
                <Text style={styles.navChipText}>🏷️ Products</Text>
              </Pressable>
            </>
          )}

          <Pressable
            style={styles.navChip}
            onPress={() => router.push("/profile")}
            accessibilityRole="button"
          >
            <Text style={styles.navChipText}>👤 Profile</Text>
          </Pressable>
          <Pressable
            style={styles.navChip}
            onPress={() => router.push("/analytics")}
            accessibilityRole="button"
          >
            <Text style={styles.navChipText}>📊 Analytics</Text>
          </Pressable>
          <Pressable
            style={styles.navChip}
            onPress={() => router.push("/biometric-test")}
            accessibilityRole="button"
          >
            <Text style={styles.navChipText}>🔐 Biometrics</Text>
          </Pressable>
          <Pressable
            style={styles.navChip}
            onPress={() => router.push("/notification-test")}
            accessibilityRole="button"
          >
            <Text style={styles.navChipText}>🔔 Notifications</Text>
          </Pressable>
        </ScrollView>

        {__DEV__ && (
          <View style={styles.devGuideWrap}>
            <WorkflowGuide />
          </View>
        )}

        {/* Cart Error Banner */}
        {cartError && (
          <View style={styles.alertBox}>
            <Text style={styles.alertText}>{cartError}</Text>
            <Pressable
              style={styles.refreshBtn}
              onPress={() => changeCart(() => getCart())}
              accessibilityRole="button"
            >
              <Text style={styles.refreshBtnText}>Refresh Cart</Text>
            </Pressable>
          </View>
        )}

        {/* QuickCart AI Assistant Banner */}
        {user?.role === "CUSTOMER" && (
          <Pressable
            style={({ pressed }) => [
              styles.aiBanner,
              pressed && styles.pressedOpacity,
            ]}
            onPress={() => router.push("/chat")}
            accessibilityRole="button"
          >
            <View style={styles.aiIconBadge}>
              <Text style={styles.aiIconText}>🤖</Text>
            </View>
            <View style={styles.aiTextCol}>
              <Text style={styles.aiTitle}>Ask QuickCart AI</Text>
              <Text style={styles.aiSubtitle}>
                Find products, compare prices & check stock
              </Text>
            </View>
            <Text style={styles.aiArrow}>→</Text>
          </Pressable>
        )}

        {/* Product Catalogue Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Product Catalogue</Text>
          {!loading && !error && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>
                {products.length} {products.length === 1 ? "item" : "items"}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.catalogueWrap}>
          {loading && (
            <View style={styles.stateCard}>
              <ActivityIndicator size="small" color="#0f766e" />
              <Text style={styles.stateText}>Loading products…</Text>
            </View>
          )}

          {error && (
            <View style={[styles.stateCard, styles.errorCard]}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {!loading && !error && products.length === 0 && (
            <View style={styles.stateCard}>
              <Text style={styles.stateText}>No products available yet.</Text>
            </View>
          )}

          {!loading &&
            !error &&
            products.map((product) => {
              const inCart =
                cartItems.find((item) => item.productId === product.id)
                  ?.quantity ?? 0;

              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  showAddToCart={role === "CUSTOMER"}
                  disabled={loadingCart || cartActionLoading}
                  atLimit={inCart >= product.stockQuantity}
                  onAddToCart={handleAddToCart}
                />
              );
            })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  brandBlock: {
    flex: 1,
    paddingRight: 12,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0f766e",
    letterSpacing: -0.3,
  },
  welcomeText: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
    fontWeight: "500",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cartPill: {
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#a7f3d0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  cartPillText: {
    color: "#065f46",
    fontWeight: "700",
    fontSize: 13,
  },
  logoutBtn: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  logoutText: {
    color: "#b91c1c",
    fontWeight: "700",
    fontSize: 13,
  },
  disabledBtn: {
    opacity: 0.55,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  quickNavRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  navChip: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  navChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
  },
  devGuideWrap: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  alertBox: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 12,
  },
  alertText: {
    color: "#991b1b",
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 8,
  },
  refreshBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#dc2626",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  aiBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 18,
    backgroundColor: "#0f766e",
    borderRadius: 16,
    padding: 14,
    shadowColor: "#0f766e",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  aiIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  aiIconText: {
    fontSize: 20,
  },
  aiTextCol: {
    flex: 1,
  },
  aiTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  aiSubtitle: {
    color: "#ccfbf1",
    fontSize: 12,
    marginTop: 2,
  },
  aiArrow: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.2,
  },
  countBadge: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  catalogueWrap: {
    paddingHorizontal: 16,
  },
  stateCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  errorCard: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
  },
  stateText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "500",
  },
  errorText: {
    color: "#b91c1c",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});
