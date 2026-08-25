    package com.ecommerce.backend.util;

    import com.ecommerce.backend.model.Category;
    import com.ecommerce.backend.model.Product;
    import com.ecommerce.backend.model.Role;
    import com.ecommerce.backend.model.User;
    import com.ecommerce.backend.repository.CategoryRepository;
    import com.ecommerce.backend.repository.ProductRepository;
    import com.ecommerce.backend.repository.UserRepository;
    import java.math.BigDecimal;
    import org.springframework.beans.factory.annotation.Autowired;
    import org.springframework.beans.factory.annotation.Value;
    import org.springframework.boot.CommandLineRunner;
    import org.springframework.security.crypto.password.PasswordEncoder;
    import org.springframework.stereotype.Component;

    @Component
    public class DatabaseSeeder implements CommandLineRunner {

        @Autowired
        private CategoryRepository categoryRepository;

        @Autowired
        private ProductRepository productRepository;

        @Autowired
        private UserRepository userRepository;

        @Autowired
        private PasswordEncoder passwordEncoder;

        @Value("${app.admin.username}")
        private String adminUsername;

        @Value("${app.admin.password}")
        private String adminPassword;

        @Override
        public void run(String... args) throws Exception {
            // 1. Seed Categories
            Category laptops = seedCategory("Laptops", "High-performance portable personal computers");
            Category smartphones = seedCategory("Smartphones", "Mobile computing devices with cellular network connectivity");
            Category audio = seedCategory("Audio", "Premium noise-canceling headphones, earbuds, and speakers");
            Category smartwatches = seedCategory("Smartwatches", "Wearable computing devices for health and tracking");

            // 2. Seed Admin User securely if env vars are present
            if (adminUsername != null && !adminUsername.trim().isEmpty() && 
                adminPassword != null && !adminPassword.trim().isEmpty()) {
                
                if (!userRepository.existsByUsername(adminUsername)) {
                    User admin = new User();
                    admin.setUsername(adminUsername);
                    admin.setEmail("admin@techstore.com");
                    admin.setPassword(passwordEncoder.encode(adminPassword));
                    admin.setRole(Role.ROLE_ADMIN);
                    userRepository.save(admin);
                    System.out.println(">>> Seeded administrator account: " + adminUsername);
                }
            } else {
                System.out.println(">>> WARNING: ADMIN_USERNAME and ADMIN_PASSWORD environment variables not provided. Admin account not seeded.");
            }

            // 3. Seed Products if empty
            if (productRepository.count() == 0) {
                seedProduct("ZenBook Pro 15", 
                            "ASUS ZenBook Pro 15 features a stunning OLED screen, high-grade specifications for creatives, and a sleek modern chassis.",
                            new BigDecimal("1299.99"), 10, 
                            "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=500", 
                            "{\"CPU\":\"Intel Core i7-12700H\",\"RAM\":\"16GB DDR5\",\"Storage\":\"1TB NVMe SSD\",\"GPU\":\"NVIDIA RTX 3050 Ti\",\"Screen\":\"15.6 OLED FHD\"}", 
                            laptops);

                seedProduct("MacBook Air M3", 
                            "Supercharged by the next-generation Apple M3 chip, the redesigned MacBook Air brings exceptional speed and power efficiency.",
                            new BigDecimal("1099.00"), 15, 
                            "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=500", 
                            "{\"CPU\":\"Apple M3 8-core\",\"RAM\":\"8GB Unified\",\"Storage\":\"512GB SSD\",\"GPU\":\"10-core GPU\",\"Screen\":\"13.6 Liquid Retina\"}", 
                            laptops);

                seedProduct("Galaxy S24 Ultra", 
                            "Welcome to the era of mobile AI. With Galaxy S24 Ultra in your hands, you can unleash whole new levels of creativity.",
                            new BigDecimal("1199.99"), 20, 
                            "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500", 
                            "{\"CPU\":\"Snapdragon 8 Gen 3\",\"RAM\":\"12GB LPDDR5X\",\"Storage\":\"256GB UFS 4.0\",\"Battery\":\"5000 mAh\",\"Camera\":\"200MP Quad Cam\"}", 
                            smartphones);

                seedProduct("iPhone 15 Pro", 
                            "Forged in titanium and featuring the groundbreaking A17 Pro chip, a customizable Action button, and a powerful camera system.",
                            new BigDecimal("999.00"), 18, 
                            "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=500", 
                            "{\"CPU\":\"Apple A17 Pro\",\"RAM\":\"8GB LPDDR5\",\"Storage\":\"128GB NVMe\",\"Battery\":\"3274 mAh\",\"Camera\":\"48MP Triple Cam\"}", 
                            smartphones);

                seedProduct("WH-1000XM5", 
                            "Sony WH-1000XM5 wireless headphones with industry-leading noise cancellation rewrite the rules for distraction-free listening.",
                            new BigDecimal("349.99"), 30, 
                            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500", 
                            "{\"Type\":\"Over-Ear\",\"Connectivity\":\"Bluetooth 5.2\",\"Battery Life\":\"30 Hours\",\"ANC\":\"Yes (Industry Leading)\",\"Weight\":\"250g\"}", 
                            audio);

                seedProduct("AirPods Pro 2", 
                            "AirPods Pro feature up to 2x more Active Noise Cancellation, plus Adaptive Audio and Transparency mode.",
                            new BigDecimal("249.00"), 25, 
                            "https://images.unsplash.com/photo-1588449668338-d15176090c6b?w=500", 
                            "{\"Type\":\"In-Ear\",\"Connectivity\":\"Bluetooth 5.3\",\"Battery Life\":\"6 Hours (30h with Case)\",\"ANC\":\"Yes\",\"Chip\":\"Apple H2\"}", 
                            audio);

                seedProduct("Apple Watch Series 9", 
                            "Smarter, brighter, and mightier. Apple Watch Series 9 is packed with powerful features to keep you connected, active, healthy, and safe.",
                            new BigDecimal("399.00"), 12, 
                            "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=500", 
                            "{\"Size\":\"45mm\",\"Connectivity\":\"GPS + Cellular\",\"Battery Life\":\"18 Hours\",\"Sensors\":\"ECG, Blood Oxygen, Temp\"}", 
                            smartwatches);

                System.out.println(">>> Seeded mock electronic products catalog.");
            }
        }

        private Category seedCategory(String name, String description) {
            return categoryRepository.findByName(name).orElseGet(() -> {
                Category category = new Category();
                category.setName(name);
                category.setDescription(description);
                return categoryRepository.save(category);
            });
        }

        private void seedProduct(String name, String description, BigDecimal price, int stock, String imageUrl, String specs, Category category) {
            Product product = new Product();
            product.setName(name);
            product.setDescription(description);
            product.setPrice(price);
            product.setStock(stock);
            product.setImageUrl(imageUrl);
            product.setSpecifications(specs);
            product.setCategory(category);
            productRepository.save(product);
        }
    }
