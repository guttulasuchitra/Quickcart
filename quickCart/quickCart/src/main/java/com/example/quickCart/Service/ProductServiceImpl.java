
package com.example.quickCart.Service;

import com.example.quickCart.Entity.Product;
import com.example.quickCart.Exception.ResourceNotFoundException;
import com.example.quickCart.Repository.ProductRepository;

import com.example.quickCart.Repository.OrderItemRepository;
import com.example.quickCart.Repository.CartItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ProductServiceImpl implements productService {

    private final ProductRepository productRepository;

    private final OrderItemRepository orderItems;
    private final CartItemRepository cartItems;

    public ProductServiceImpl(ProductRepository productRepository,
                              OrderItemRepository orderItems,
                              CartItemRepository cartItems) {
        this.orderItems = orderItems;
        this.cartItems = cartItems;
        this.productRepository = productRepository;
    }

    // Get all products
    @Override
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Get product by ID
    @Override
    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Product not found with ID: " + id));
    }

    // Create product
    @Override
    public Product createProduct(Product product) {
        product.setId(null);
        return productRepository.save(product);
    }

    // Update product
    @Override
    public Product updateProduct(Long id, Product product) {

        Product existingProduct = productRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Product not found with ID: " + id));

        existingProduct.setName(product.getName());
        existingProduct.setPrice(product.getPrice());
        existingProduct.setDescription(product.getDescription());
        existingProduct.setStockQuantity(product.getStockQuantity());
        existingProduct.setImageUrl(product.getImageUrl());
        if (product.getImageData() != null) {
            existingProduct.setImageData(product.getImageData());
        }

        return productRepository.save(existingProduct);
    }

    // Delete product
    @Override
    @Transactional
    public void deleteProduct(Long id) {
        Product existingProduct = productRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
        if (orderItems.existsByProductId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This product is part of an order and cannot be deleted.");
        }
        if (cartItems.existsByProduct_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This product is in a shopping cart and cannot be deleted.");
        }
        productRepository.delete(existingProduct);
    }

    @Override
    public List<Product> searchProducts(
            String keyword,
            Double maxPrice,
            boolean availableOnly) {
        return productRepository.searchProducts(
                keyword,
                maxPrice,
                availableOnly
        );
    }
}
