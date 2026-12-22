import { useCallback, useContext, useRef, useState } from "react";

import { Alert } from "react-native";
import { useFocusEffect } from "expo-router";

import { SessionContext } from "../services/session";
import { getUser, removeSession, type UserProfile } from "../services/tokenService";
import { getProducts } from "../services/productService";
import { SessionExpiredError } from "../services/api";
import { getCart } from "../services/cartService";
import type { CartResponse } from "../types/cartApi";
import type { Product } from "../types/product";

export function useShop() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [loadingCart, setLoadingCart] = useState(true);
  const [cartActionLoading, setCartActionLoading] = useState(false);
  const pending = useRef(false);
  const signingOut = useRef(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { role, setRole } = useContext(SessionContext);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    setLoggingOut(true);
    try {
      await removeSession();
      setCart(null);
      setRole(null);
    } catch {
      signingOut.current = false;
      setLoggingOut(false);
      Alert.alert("Logout failed", "Please try again.");
    }
  }, [setRole]);

  useFocusEffect(useCallback(() => {
    let active = true;
    getUser().then(profile => {
      if (active) setUser(profile);
    }).catch(() => console.warn("Unable to load user profile"));

    async function loadProducts() {
      try {
        setLoading(true);
        setError(null);

        const data = await getProducts();

        if (active) setProducts(data);
      } catch (err) {
        if (!active) return;
        if (err instanceof SessionExpiredError) {
          setError(err.message);
          await handleLogout();
          return;
        }
        const message =
          err instanceof Error ? err.message : "Unable to load products.";

        setError(message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();
    return () => { active = false; };
  }, [handleLogout]));

  useFocusEffect(useCallback(() => {
    let active = true;
    if (role !== "CUSTOMER") return;
    setLoadingCart(true);
    setCartError(null);
    getCart()
      .then(data => { if (active) setCart(data); })
      .catch(err => {
        if (!active) return;
        if (err instanceof SessionExpiredError) return handleLogout();
        setCartError(err instanceof Error ? err.message : "Unable to load cart.");
      })
      .finally(() => { if (active) setLoadingCart(false); });
    return () => { active = false; };
  }, [handleLogout, role]));

  async function changeCart(request: () => Promise<CartResponse>) {
    if (role !== "CUSTOMER" || pending.current || loadingCart || signingOut.current) return;
    pending.current = true;
    setCartActionLoading(true);
    setCartError(null);
    try {
      setCart(await request());
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await handleLogout();
      } else {
        setCartError(err instanceof Error ? err.message : "Unable to update cart.");
      }
    } finally {
      pending.current = false;
      setCartActionLoading(false);
    }
  }

  return {
    role, cart, cartError, loadingCart, cartActionLoading, changeCart,
    products, loading, error, user, loggingOut, handleLogout,
  };
}
