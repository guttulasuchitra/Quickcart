import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

// Define the properties accepted by ProductCard
type ProductCardProps = {
  productName: string;
  price: number;
  stockQuantity: number;
};

// Create reusable ProductCard component
export default function ProductCard({
  productName,
  price,
  stockQuantity,
}: ProductCardProps) {

  return (
    <View style={styles.card}>

      <Text style={styles.productName}>
        {productName}
      </Text>

      <Text style={styles.price}>
        ₹{price.toFixed(2)}
      </Text>

      <Text style={styles.stock}>
        Stock Available: {stockQuantity}
      </Text>

    </View>
  );
}

// Component styling
const styles = StyleSheet.create({

  card: {
    backgroundColor: '#e0f2f1',
    padding: 16,
    margin: 10,
    borderRadius: 10,
    elevation: 3,
  },

  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00695c',
  },

  price: {
    fontSize: 20,
    marginTop: 10,
    fontWeight: 'bold',
  },

  stock: {
    fontSize: 14,
    marginTop: 8,
    color: 'green',
  },

});
