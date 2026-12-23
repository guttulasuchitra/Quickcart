import { useContext, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SessionContext } from "../services/session";
import { removeSession } from "../services/tokenService";
import { useAdminError } from "../hooks/useAdminRequest";
import { router } from "expo-router";

import {
  addProduct,
  getProductById,
  updateProduct,
} from "../services/productService";

export function ProductEditor({ id }: { id?: number }) {
  const { setRole } = useContext(SessionContext);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function logout() {
    if (busy) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await removeSession();
      setRole(null);
    } catch {
      setLogoutError("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  const creating = id === undefined;

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const [loading, setLoading] = useState(!creating);
  const [saving, setSaving] = useState(false);
  const busy = saving || loggingOut;
  const [error, setError] = useState<string | null>(null);

  const describeError = useAdminError();
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/admin-products");
  }

  // Load selected product
  useEffect(() => {
    let active = true;
    async function loadProduct() {
      if (id === undefined) return;
      if (!Number.isSafeInteger(id) || id <= 0) {
        setError("Invalid product ID.");
        setLoading(false);
        return;
      }

      try {
        const product = await getProductById(id);

        if (!active) return;
        setName(product.name);
        setPrice(String(product.price));
        setDescription(product.description);
        setStockQuantity(String(product.stockQuantity));
        setImageUrl(product.imageUrl ?? "");
      } catch (err) {
        if (active) setError(await describeError(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => { active = false; };
  }, [id, describeError]);

  async function handleSave() {
    if (busy) return;
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);

    if (!trimmedName) {
      setMessage("Product name is required.");
      return;
    }

    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setMessage("Enter a valid price greater than zero.");
      return;
    }

    if (!trimmedDescription) {
      setMessage("Description is required.");
      return;
    }

    if (
      !stockQuantity.trim() ||
      !Number.isInteger(numericStock) ||
      numericStock > 2147483647 || numericStock < 0
    ) {
      setMessage("Stock quantity must be a non-negative whole number.");
      return;
    }

    if (imageUrl.trim().length > 1000) {
      setMessage("Image URL is too long.");
      return;
    }

    try {
      setMessage("");
      setSaving(true);

      const data = {
        name: trimmedName,
        price: numericPrice,
        description: trimmedDescription,
        stockQuantity: numericStock,
        imageUrl: imageUrl.trim() || null,
      };
      if (creating) await addProduct(data);
      else await updateProduct(id, data);
      setSaved(true);
    } catch (err) {
      setMessage(await describeError(err));
    } finally {
      setSaving(false);
    }
  }

  const navigation = (
    <View style={styles.navContainer}>
      <View style={styles.navigation}>
        <Pressable accessibilityRole="button" disabled={busy}
          style={[styles.navButton, busy && styles.disabledButton]}
          onPress={() => router.dismissTo("/products")}>
          <Text style={styles.buttonText}>Admin Home</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} onPress={logout}
          style={[styles.navButton, styles.logout, busy && styles.disabledButton]}>
          <Text style={styles.buttonText}>{loggingOut ? "Logging out..." : "Logout"}</Text>
        </Pressable>
      </View>
      {!!logoutError && <Text accessibilityRole="alert" style={styles.error}>{logoutError}</Text>}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        {navigation}
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.loadingText}>Loading product...</Text>
      </View>
    );
  }


  if (saved) {
    return (
      <View style={styles.center}>
        {navigation}
        <Text accessibilityRole="alert" style={styles.heading}>{creating ? `Product "${name.trim()}" added successfully.` : "Product updated successfully."}</Text>
        <Pressable accessibilityRole="button" style={styles.saveButton} disabled={busy} onPress={goBack}>
          <Text style={styles.buttonText}>OK</Text>
        </Pressable>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        {navigation}
        <Text style={styles.error}>{error}</Text>

        <Pressable accessibilityRole="button"
          style={styles.secondaryButton}
          disabled={busy} onPress={goBack}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      {navigation}
      <Text style={styles.heading}>{creating ? "Add New Product" : "Edit Product"}</Text>

      <Text style={styles.label}>Product Name *</Text>
      <TextInput
        editable={!busy}
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Enter product name"
      />

      <Text style={styles.label}>Price (₹) *</Text>
      <TextInput
        editable={!busy}
        style={styles.input}
        value={price}
        onChangeText={setPrice}
        placeholder="Enter price"
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Description *</Text>
      <TextInput
        editable={!busy}
        style={[styles.input, styles.descriptionInput]}
        value={description}
        onChangeText={setDescription}
        placeholder="Enter product description"
        multiline
        textAlignVertical="top"
      />

      <Text style={styles.label}>Stock Quantity *</Text>
      <TextInput
        editable={!busy}
        style={styles.input}
        value={stockQuantity}
        onChangeText={setStockQuantity}
        placeholder="Enter stock quantity"
        keyboardType="number-pad"
      />

      <Text style={styles.label}>Image URL</Text>
      <TextInput
        editable={!busy}
        style={styles.input}
        value={imageUrl}
        onChangeText={setImageUrl}
        placeholder="Enter image URL (optional)"
        autoCapitalize="none"
        keyboardType="url"
      />
      {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}

      <Pressable accessibilityRole="button"
        style={[
          styles.saveButton,
          busy && styles.disabledButton,
        ]}
        onPress={handleSave}
        disabled={busy}
      >
        <Text style={styles.buttonText}>
          {creating ? (saving ? "Saving..." : "Add Product") : (saving ? "Updating..." : "Update Product")}
        </Text>
      </Pressable>

      <Pressable accessibilityRole="button"
        style={styles.cancelButton}
        onPress={goBack}
        disabled={busy}
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  navContainer: { alignSelf: "stretch", marginBottom: 20 },
  navigation: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  navButton: { backgroundColor: "#455a64", padding: 12, borderRadius: 6 },
  logout: { backgroundColor: "#d32f2f" },
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00695c",
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 6,
    marginTop: 12,
    color: "#333333",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  descriptionInput: {
    minHeight: 100,
  },
  saveButton: {
    backgroundColor: "#00796b",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 24,
  },
  cancelButton: {
    padding: 14,
    alignItems: "center",
    marginBottom: 30,
  },
  secondaryButton: {
    backgroundColor: "#455a64",
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 16,
  },
  cancelText: {
    color: "#d32f2f",
    fontWeight: "bold",
  },
  loadingText: {
    marginTop: 10,
    color: "#555555",
  },
  error: {
    color: "#d32f2f",
    fontSize: 16,
    textAlign: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
});
