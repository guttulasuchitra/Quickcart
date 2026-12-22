import { useLocalSearchParams } from "expo-router";
import { ProductEditor } from "../components/ProductEditor";

export default function AdminEditProductScreen() {
  const { productId } = useLocalSearchParams<{
    productId: string;
  }>();

  return <ProductEditor key={productId} id={Number(productId)} />;
}

