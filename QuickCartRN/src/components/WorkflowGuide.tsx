import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// Each row connects a real source location under src/ to the action it performs.
// These examples are read-only. Stepping through them never sends API requests.
type Step = [source: string, code: string, explanation: string];
const flows: Record<string, Step[]> = {
  "Login": [
    ["app/_layout.tsx → app/index.tsx", "role ? <HomeScreen /> : <LoginScreen />", "At startup the layout reads the saved token and user. The index screen uses their role to choose the first screen."],
    ["app/login.tsx • handleLogin", "const user = await login(…)", "Press Login to send the form to authService.ts. await pauses this function until the request finishes."],
    ["services/authService.ts", "POST /api/auth/login", "Spring Boot returns a token and profile. saveToken and saveUser persist the session in browser tab storage or native SecureStore."],
    ["app/login.tsx → app/_layout.tsx", "setRole(user.role)", "The session context changes. React renders the catalogue and Expo Router enables the screens for this role."]
  ],
  "Catalogue": [
    ["app/products.tsx • HomeScreen", "const { products, role, … } = useShop()", "The screen asks a hook for data and actions. A hook lets screens share logic."],
    ["hooks/useShop.ts → services/productService.ts", "getProducts() → GET /api/products", "When the screen gains focus, the hook requests the latest catalogue. The service attaches the saved JWT as a bearer token."],
    ["components/ProductCard.tsx", "product.stockQuantity <= 0", "Each card reads one product. Customers can add available items. Admins see management links instead."]
  ],
  "Cart": [
    ["components/ProductCard.tsx", "onPress={() => onAddToCart(product)}", "The card passes the selected product back to its parent screen."],
    ["app/products.tsx • handleAddToCart", "addCartItem({ productId: product.id, quantity: 1 })", "For example, tapping Add on product 2 sends its ID and one unit to POST /api/cart/items."],
    ["hooks/useShop.ts • changeCart", "setCart(await request())", "The server returns the updated cart. React renders the new totalItems count. A pending flag blocks repeated taps while saving."],
    ["app/cart.tsx • decreaseQuantity", "item.quantity === 1", "Minus removes the cart line at one unit. Otherwise updateCartItem sends the reduced quantity using the cart item ID."]
  ],
  "Checkout": [
    ["app/cart.tsx", "onPress={() => setCheckoutNotice(true)}", "Proceed to Checkout currently displays a message. It does not create an order."],
    ["services/orderService.ts", "placeOrder() → POST /api/orders", "This service is available, but the cart button does not call it. An order will not appear in My Orders from that tap."]
  ],
  "My Orders": [
    ["app/products.tsx → app/orders.tsx", "router.push('/orders')", "The customer opens My Orders. The screen uses the OrderHistory component."],
    ["components/OrderHistory.tsx", "getOrders() → GET /api/orders", "Without an order ID the component loads the signed-in customer's history."],
    ["app/order-details.tsx", "getOrder(orderId) → GET /api/orders/{id}", "The same component receives an ID and requests just that order."]
  ],
  "Manage Products": [
    ["app/admin-products.tsx", "useFocusEffect → loadProducts()", "Opening Manage Products or returning from a form reloads the list. Refresh calls the same function."],
    ["app/admin-add-product.tsx", "<ProductEditor />", "No ID means a blank form. After validation, handleSave calls addProduct with POST /api/products."],
    ["app/admin-edit-product.tsx", "<ProductEditor key={productId} id={Number(productId)} />", "With an ID, getProductById loads the existing fields. Changing the key resets the form for another product."],
    ["components/ProductEditor.tsx • handleSave", "updateProduct(id, data) → PUT /api/products/{id}", "Saving shows a success message. OK returns to the list, where the saved price appears."],
    ["app/admin-products.tsx • handleDelete", "deleteProduct(id) → DELETE /api/products/{id}", "After confirmation the list removes the row only on success. A product used in a cart or order stays in the list."]
  ],
  "Admin Orders": [
    ["app/admin-orders.tsx", "getAllOrders() → GET /api/orders/admin/all", "The administrator opens the order list and selects an order."],
    ["app/admin-order-details.tsx", "getAdminOrder(orderId)", "The detail screen loads the selected order and offers actions for its current status."],
    ["services/orderService.ts", "updateOrderStatus(id, status) → PATCH /api/orders/admin/{id}/status", "The server returns the updated order. Customers see the change when their order data reloads."]
  ],
  "Logout": [
    ["components/ProductEditor.tsx", "router.dismissTo('/products')", "Admin Home returns to the catalogue while keeping the current session."],
    ["components/ProductEditor.tsx • logout", "await removeSession() → setRole(null)", "Logout clears the saved session first. The layout then removes protected screens and shows login."]
  ]
};

export default function WorkflowGuide() {
  const [topic, setTopic] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const steps = topic ? flows[topic] : [];
  const step = steps[index];

  function button(label: string, action: () => void, selected = false) {
    return (
      <Pressable key={label} accessibilityRole="button" onPress={action}
        style={[styles.button, selected && styles.active]}>
        <Text style={[styles.label, selected && styles.white]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.panel}>
      {button(topic ? "Close code walkthrough" : "Explore QuickCart code", () => {
        setIndex(0);
        setTopic(topic ? null : "Login");
      })}
      {topic && (
        <>
          <Text style={styles.body}>Choose a workflow. These examples explain the code without changing any data.</Text>
          <View style={styles.row}>
            {Object.keys(flows).map(name => button(name, () => {
              setIndex(0);
              setTopic(name);
            }, name === topic))}
          </View>
          <View accessibilityLiveRegion="polite" style={styles.card}>
            <Text style={styles.label}>{topic} · {index + 1} of {steps.length}</Text>
            <Text selectable style={styles.body}>{step[0]}</Text>
            <Text selectable style={styles.code}>{step[1]}</Text>
            <Text style={styles.body}>{step[2]}</Text>
          </View>
          <View style={styles.row}>
            {index > 0 && button("Previous", () => setIndex(index - 1))}
            {button(index + 1 === steps.length ? "Restart" : "Next step",
              () => setIndex((index + 1) % steps.length), true)}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { margin: 12, gap: 10, alignItems: "flex-start" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  card: { alignSelf: "stretch", backgroundColor: "white", padding: 16, gap: 10, borderRadius: 12 },
  button: { padding: 12, borderRadius: 8, backgroundColor: "#d8efeb" },
  active: { backgroundColor: "#00695c" },
  label: { color: "#00594e", fontWeight: "bold" },
  white: { color: "white" },
  body: { color: "#344054", fontSize: 15, lineHeight: 22 },
  code: { padding: 12, backgroundColor: "#152d35", color: "#acf3dc", borderRadius: 6, lineHeight: 21 },
});
