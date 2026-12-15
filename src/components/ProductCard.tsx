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
  onAddToCart: (product: Product) => void;
};

export default function ProductCard({
  product,
  onAddToCart,
}: ProductCardProps) {
  const outOfStock = product.stockQuantity <= 0;

  return (
    <View style={styles.card}>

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

      <Pressable
        style={[
          styles.button,
          outOfStock && styles.disabledButton,
        ]}
        disabled={outOfStock}
        onPress={() => onAddToCart(product)}
      >
        <Text style={styles.buttonText}>
          {outOfStock ? 'Unavailable' : 'Add to Cart'}
        </Text>
      </Pressable>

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
