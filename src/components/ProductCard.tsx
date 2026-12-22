import { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
} from 'react-native';

import type { Product } from '../types/product';

type ProductCardProps = {
  product: Product;
  showAddToCart: boolean;
  disabled?: boolean;
  atLimit?: boolean;
  onAddToCart: (product: Product) => void;
};

export default function ProductCard({
  product,
  onAddToCart,
  showAddToCart,
  disabled,
  atLimit,
}: ProductCardProps) {
  const outOfStock = product.stockQuantity <= 0;
  const blocked = Boolean(outOfStock || disabled || atLimit);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = product.imageUrl?.trim();
  const imageUri = photo && photo !== failedUrl
    ? photo
    : product.imageData
      ? `data:image/png;base64,${product.imageData}`
      : undefined;

  return (
    <View style={styles.card}>

      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          onError={() => { if (photo) setFailedUrl(photo); }}
          accessibilityLabel={product.name}
          style={styles.productImage}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text>No Image</Text>
        </View>
      )}

      <Text style={styles.productName}>
        {product.name}
      </Text>

      <Text style={styles.price}>
        ₹{product.price.toFixed(2)}
      </Text>

      <Text style={styles.stock}>
        {outOfStock
          ? 'Out of Stock'
          : `Available Stock: ${product.stockQuantity}`}
      </Text>

      {showAddToCart && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: blocked }}
          style={[
            styles.button,
            blocked && styles.disabledButton,
          ]}
          disabled={blocked}
          onPress={() => onAddToCart(product)}
        >
          <Text style={styles.buttonText}>
            {outOfStock ? 'Unavailable' : atLimit ? 'Stock limit reached' : 'Add to Cart'}
          </Text>
        </Pressable>
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    margin: 10,
    borderRadius: 12,
    elevation: 3,
  },
  productImage: {
    width: '100%',
    height: 150,
  },
  imagePlaceholder: {
    height: 150,
    backgroundColor: '#eeeeee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 12,
    color: '#333333',
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    color: '#00695c',
  },
  stock: {
    fontSize: 14,
    marginTop: 8,
    color: '#555555',
  },
  button: {
    backgroundColor: '#00796b',
    padding: 12,
    marginTop: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#999999',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
