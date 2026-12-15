import { useState } from 'react';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import ProductCard from '../components/ProductCard';

import type { CartItem } from '../types/cart';
import type { Product } from '../types/product';

const products: Product[] = [
  {
    id: 101,
    name: 'Bluetooth Speaker Pro',
    price: 2499,
    description: 'Portable Bluetooth speaker',
    stockQuantity: 40,
    imageUrl:
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600',
  },
  {
    id: 102,
    name: 'Wireless Headphones',
    price: 3999,
    description: 'Wireless noise-isolating headphones',
    stockQuantity: 35,
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
  },
  {
    id: 103,
    name: 'Smart Watch',
    price: 5999,
    description: 'Smart watch with fitness tracking',
    stockQuantity: 0,
  },
];

export default function HomeScreen() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  function handleAddToCart(product: Product) {
    setCartItems(previousItems => {
      const existingItem = previousItems.find(
        item => item.product.id === product.id
      );

      if (existingItem) {
        if (existingItem.quantity >= product.stockQuantity) {
          return previousItems;
        }

        return previousItems.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      if (product.stockQuantity <= 0) {
        return previousItems;
      }

      return [...previousItems, { product, quantity: 1 }];
    });
  }

  function increaseQuantity(productId: number) {
    setCartItems(previousItems =>
      previousItems.map(item =>
        item.product.id === productId &&
        item.quantity < item.product.stockQuantity
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(productId: number) {
    setCartItems(previousItems =>
      previousItems
        .map(item =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  function removeFromCart(productId: number) {
    setCartItems(previousItems =>
      previousItems.filter(
        item => item.product.id !== productId
      )
    );
  }

  const totalQuantity = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const grandTotal = cartItems.reduce(
    (total, item) =>
      total + item.product.price * item.quantity,
    0
  );

  return (
    <ScrollView style={styles.container}>

      <View style={styles.header}>
        <Text style={styles.heading}>QuickCart</Text>
        <Text style={styles.cartCount}>
          Cart: {totalQuantity}
        </Text>
      </View>

      <Text style={styles.sectionHeading}>
        Product Catalogue
      </Text>

      {products.map(product => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={handleAddToCart}
        />
      ))}

      <View style={styles.cartSection}>
        <Text style={styles.sectionHeading}>
          Shopping Cart
        </Text>

        {cartItems.length === 0 ? (
          <Text style={styles.emptyCart}>
            Your cart is empty.
          </Text>
        ) : (
          cartItems.map(item => (
            <View key={item.product.id} style={styles.cartItem}>

              <Text style={styles.productName}>
                {item.product.name}
              </Text>

              <Text>
                ₹{item.product.price.toFixed(2)} × {item.quantity}
              </Text>

              <Text style={styles.subtotal}>
                Subtotal: ₹
                {(item.product.price * item.quantity).toFixed(2)}
              </Text>

              <View style={styles.actions}>
                <Pressable
                  style={styles.quantityButton}
                  onPress={() => decreaseQuantity(item.product.id)}
                >
                  <Text style={styles.buttonText}>−</Text>
                </Pressable>

                <Text style={styles.quantity}>
                  {item.quantity}
                </Text>

                <Pressable
                  style={styles.quantityButton}
                  disabled={item.quantity >= item.product.stockQuantity}
                  onPress={() => increaseQuantity(item.product.id)}
                >
                  <Text style={styles.buttonText}>+</Text>
                </Pressable>

                <Pressable
                  style={styles.removeButton}
                  onPress={() => removeFromCart(item.product.id)}
                >
                  <Text style={styles.buttonText}>Remove</Text>
                </Pressable>
              </View>

            </View>
          ))
        )}

        <View style={styles.totalSection}>
          <Text style={styles.totalText}>
            Total Quantity: {totalQuantity}
          </Text>

          <Text style={styles.grandTotal}>
            Grand Total: ₹{grandTotal.toFixed(2)}
          </Text>
        </View>

      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00695c',
  },
  cartCount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00796b',
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: 'bold',
    margin: 12,
  },
  emptyCart: {
    padding: 16,
    color: '#777777',
  },
  cartSection: {
    marginTop: 20,
    paddingBottom: 30,
  },
  cartItem: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginHorizontal: 10,
    marginVertical: 6,
    borderRadius: 10,
  },
  productName: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  subtotal: {
    fontWeight: 'bold',
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 12,
  },
  quantityButton: {
    backgroundColor: '#00796b',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  quantity: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: '#d32f2f',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  totalSection: {
    backgroundColor: '#ffffff',
    padding: 18,
    margin: 10,
    borderRadius: 10,
  },
  totalText: {
    fontSize: 17,
  },
  grandTotal: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#00695c',
    marginTop: 8,
  },
});
