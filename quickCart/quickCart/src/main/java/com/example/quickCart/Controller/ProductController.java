package com.example.quickCart.Controller;

import com.example.quickCart.Entity.Product;
import com.example.quickCart.Service.productService;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final productService productService;

    public ProductController(productService productService) {
        this.productService = productService;
    }

    // GET: http://localhost:8080/api/products
    @GetMapping
    public List<Product> getAllProducts() {
        return productService.getAllProducts();
    }

    @GetMapping("/search")
    public List<Product> searchProducts(
            @RequestParam String keyword,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(defaultValue = "true") boolean availableOnly) {
        return productService.searchProducts(
                keyword,
                maxPrice,
                availableOnly);
    }

    // GET: http://localhost:8080/api/products/{id}
    @GetMapping("/{id}")
    public Product getProductById(@PathVariable Long id) {
        return productService.getProductById(id);
    }

    // POST: http://localhost:8080/api/products
    @PostMapping
    public Product createProduct(@Valid @RequestBody Product product) {
        return productService.createProduct(product);
    }

    // PUT: http://localhost:8080/api/products/{id}
    @PutMapping("/{id}")
    public Product updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody Product product) {

        return productService.updateProduct(id, product);
    }

    // DELETE: http://localhost:8080/api/products/{id}
    @DeleteMapping("/{id}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
    }
}

