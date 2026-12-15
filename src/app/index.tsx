import {
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';

import ProductCard from '../components/ProductCard';

export default function App() {

  return (

    <ScrollView style={styles.container}>

      <Text style={styles.heading}>
        QuickCart Product Catalogue
      </Text>

      <ProductCard
        productName="Bluetooth Speaker Pro"
        price={2499}
        stockQuantity={40}
      />

      <ProductCard
        productName="Wireless Headphones"
        price={3999}
        stockQuantity={35}
      />

      <ProductCard
        productName="Smart Watch"
        price={5999}
        stockQuantity={25}
      />

    </ScrollView>

  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },

  heading: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 20,
  },

});
