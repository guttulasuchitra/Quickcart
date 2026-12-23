import { useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import RazorpayCheckout from "react-native-razorpay";
import { useShop } from "../hooks/useShop";
import { getCart, removeCartItem, updateCartItem } from "../services/cartService";
import { placeOrder } from "../services/orderService";
import { createPaymentOrder, verifyPayment } from "../services/paymentService";
import type { CartItemResponse } from "../types/cartApi";

function continueShopping() {
  if (router.canGoBack()) router.back();
  else router.replace("/products");
}

export default function CartScreen() {
  const {
    cart, products, user, loading: loadingProducts, loadingCart, cartError,
    cartActionLoading: actionLoading, changeCart, error: productError,
  } = useShop();
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkingOutRef = useRef(false);
  const loading = loadingCart || loadingProducts;
  const error = cartError ?? productError;

  async function handleCheckout() {
    if (checkingOutRef.current) return;
    if (Platform.OS === "web") {
      setCheckoutError("Razorpay Checkout is only available on Android/iOS.");
      return;
    }

    checkingOutRef.current = true;
    setCheckingOut(true);
    setCheckoutError(null);

    try {
      const orderRes = await placeOrder();
      const payOrder = await createPaymentOrder(orderRes.order.orderId);

      const paymentData = await RazorpayCheckout.open({
        description: `QuickCart Order #${payOrder.orderId}`,
        currency: payOrder.currency,
        key: payOrder.razorpayKeyId,
        amount: payOrder.amount,
        name: "QuickCart",
        order_id: payOrder.razorpayOrderId,
        prefill: {
          email: user?.email ?? "",
          name: user?.name ?? "",
        },
        theme: { color: "#00796b" },
      });

      const verification = await verifyPayment({
        paymentId: payOrder.paymentId,
        razorpayOrderId: paymentData.razorpay_order_id,
        razorpayPaymentId: paymentData.razorpay_payment_id,
        razorpaySignature: paymentData.razorpay_signature,
      });

      await changeCart(getCart);
      Alert.alert("Payment Successful", verification.message);
      router.replace({
        pathname: "/order-details",
        params: { orderId: String(verification.orderId) },
      });
    } catch (err: unknown) {
      console.log("[PAYMENT] Checkout error:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "description" in err
            ? String((err as { description: unknown }).description)
            : "Payment was cancelled or failed.";
      setCheckoutError(message);
      Alert.alert("Payment Error", message);
    } finally {
      checkingOutRef.current = false;
      setCheckingOut(false);
    }
  }

  function increaseQuantity(item: CartItemResponse) {
    return changeCart(() => updateCartItem(item.itemId, { quantity: item.quantity + 1 }));
  }

  function decreaseQuantity(item: CartItemResponse) {
    return item.quantity === 1
      ? removeFromCart(item.itemId)
      : changeCart(() => updateCartItem(item.itemId, { quantity: item.quantity - 1 }));
  }

  function removeFromCart(itemId: number) {
    return changeCart(() => removeCartItem(itemId));
  }

  // Display loading screen
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading your cart...</Text>
      </View>
    );
  }

  // Display error
  if (error && !cart) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>

        <Pressable accessibilityRole="button"
          style={styles.primaryButton}
          onPress={continueShopping}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const cartItems = cart?.items ?? [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={continueShopping}>
          <Text style={styles.backButton}>← Continue Shopping</Text>
        </Pressable>

        <Text style={styles.heading}>Shopping Cart</Text>
      </View>

      <ScrollView>
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {cartItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🛒</Text>

            <Text style={styles.emptyHeading}>
              Your cart is empty
            </Text>

            <Text style={styles.message}>
              Add some products to get started.
            </Text>

            <Pressable accessibilityRole="button"
              style={styles.primaryButton}
              onPress={continueShopping}
            >
              <Text style={styles.buttonText}>
                Browse Products
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Cart Items */}
            {cartItems.map((item) => {
              const product = products.find(
                (p) => p.id === item.productId
              );

              const stockLimitReached =
                product !== undefined &&
                item.quantity >= product.stockQuantity;

              return (
                <View key={item.itemId} style={styles.cartItem}>
                  {product?.imageUrl ? (
                    <Image
                      accessibilityLabel={item.productName}
                      source={{ uri: product.imageUrl }}
                      style={styles.productImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Text>No Image</Text>
                    </View>
                  )}

                  <View style={styles.itemDetails}>
                    <Text style={styles.productName}>
                      {item.productName}
                    </Text>

                    <Text style={styles.price}>
                      ₹{item.unitPrice.toFixed(2)}
                    </Text>

                    <Text style={styles.subtotal}>
                      Subtotal: ₹{item.subtotal.toFixed(2)}
                    </Text>

                    {/* Quantity Controls */}
                    <View style={styles.actions}>
                      <Pressable accessibilityRole="button"
                        style={[
                          styles.quantityButton,
                          actionLoading && styles.disabledButton,
                        ]}
                        disabled={actionLoading}
                        onPress={() => decreaseQuantity(item)}
                      >
                        <Text style={styles.buttonText}>−</Text>
                      </Pressable>

                      <Text style={styles.quantity}>
                        {item.quantity}
                      </Text>

                      <Pressable accessibilityRole="button"
                        style={[
                          styles.quantityButton,
                          (actionLoading || stockLimitReached) &&
                            styles.disabledButton,
                        ]}
                        disabled={actionLoading || stockLimitReached}
                        onPress={() => increaseQuantity(item)}
                      >
                        <Text style={styles.buttonText}>+</Text>
                      </Pressable>
                    </View>

                    <Pressable accessibilityRole="button"
                      disabled={actionLoading}
                      onPress={() => removeFromCart(item.itemId)}
                    >
                      <Text style={styles.removeText}>
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            {/* Cart Summary */}
            <View style={styles.summary}>
              <Text style={styles.summaryHeading}>
                Order Summary
              </Text>

              <View style={styles.summaryRow}>
                <Text>Total Items</Text>
                <Text>{cart?.totalItems ?? 0}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text>Grand Total</Text>

                <Text style={styles.grandTotal}>
                  ₹{(cart?.totalAmount ?? 0).toFixed(2)}
                </Text>
              </View>

              <Pressable accessibilityRole="button"
                style={[
                  styles.checkoutButton,
                  (actionLoading || checkingOut) && styles.disabledButton,
                ]}
                disabled={actionLoading || checkingOut}
                onPress={handleCheckout}
              >
                {checkingOut ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.buttonText}>
                    Proceed to Checkout
                  </Text>
                )}
              </Pressable>
              {checkoutError && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {checkoutError}
                </Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  header: {
    backgroundColor: "#ffffff",
    padding: 16,
  },
  backButton: {
    color: "#00796b",
    fontSize: 15,
    marginBottom: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00695c",
  },
  message: {
    color: "#777777",
    marginTop: 10,
    textAlign: "center",
  },
  error: {
    color: "#d32f2f",
    textAlign: "center",
    marginBottom: 16,
  },
  emptyContainer: {
    alignItems: "center",
    padding: 40,
  },
  emptyIcon: {
    fontSize: 55,
  },
  emptyHeading: {
    fontSize: 21,
    fontWeight: "bold",
    marginTop: 15,
  },
  cartItem: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    margin: 10,
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  productImage: {
    width: "30%",
    maxWidth: 110,
    height: 130,
  },
  imagePlaceholder: {
    width: 110,
    height: 130,
    backgroundColor: "#eeeeee",
    justifyContent: "center",
    alignItems: "center",
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontSize: 17,
    fontWeight: "bold",
  },
  price: {
    fontSize: 16,
    color: "#00796b",
    marginTop: 6,
  },
  subtotal: {
    fontWeight: "bold",
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  quantityButton: {
    backgroundColor: "#00796b",
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 5,
  },
  quantity: {
    fontSize: 16,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.4,
  },
  removeText: {
    color: "#d32f2f",
    marginTop: 10,
    fontWeight: "bold",
  },
  summary: {
    backgroundColor: "#ffffff",
    padding: 20,
    margin: 10,
    borderRadius: 10,
  },
  summaryHeading: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  grandTotal: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  primaryButton: {
    backgroundColor: "#00796b",
    padding: 13,
    borderRadius: 8,
    marginTop: 20,
  },
  checkoutButton: {
    backgroundColor: "#00796b",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
