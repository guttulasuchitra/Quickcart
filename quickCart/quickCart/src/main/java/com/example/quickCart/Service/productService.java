package com.example.quickCart.Service;

import com.example.quickCart.Entity.Product;

import java.util.List;

public interface productService {
    List<Product> getAllProducts();
    Product getProductById(Long id);
    Product createProduct(Product product);
    Product updateProduct(Long id, Product product);
    void deleteProduct(Long id);
    List<Product> searchProducts(String keyword, Double maxPrice, boolean availableOnly);
}
