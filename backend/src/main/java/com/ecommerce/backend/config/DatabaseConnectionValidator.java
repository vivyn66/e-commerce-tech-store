package com.ecommerce.backend.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;

public class DatabaseConnectionValidator implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final Logger logger = LoggerFactory.getLogger(DatabaseConnectionValidator.class);

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        Environment env = context.getEnvironment();

        // Retrieve datasource configuration
        String url = env.getProperty("spring.datasource.url");
        String username = env.getProperty("spring.datasource.username");
        String password = env.getProperty("spring.datasource.password");
        String driverClassName = env.getProperty("spring.datasource.driver-class-name");

        // If no URL is defined, skip validation (let Spring Boot handle it)
        if (url == null || url.trim().isEmpty()) {
            return;
        }

        // If the URL has unresolved placeholders, fail fast with a friendly message
        if (url.contains("${")) {
            logger.error("=======================================================================");
            logger.error("CRITICAL: MISSING DATABASE ENVIRONMENT VARIABLES!");
            logger.error("The datasource URL contains unresolved placeholders: {}", url);
            logger.error("Please ensure that DB_URL, DB_USERNAME, and DB_PASSWORD are set.");
            logger.error("=======================================================================");
            System.exit(1);
        }

        logger.info(">>> [Pre-Flight Check] Validating database connection to: {}", url);

        // Load driver class if specified to ensure it is present
        if (driverClassName != null && !driverClassName.trim().isEmpty()) {
            try {
                Class.forName(driverClassName);
            } catch (ClassNotFoundException e) {
                logger.error("CRITICAL: Database driver class not found: {}", driverClassName);
                System.exit(1);
            }
        }

        // Test connection
        try (Connection ignored = DriverManager.getConnection(url, username, password)) {
            logger.info(">>> [Pre-Flight Check] Database connection verified successfully!");
        } catch (SQLException e) {
            logger.error("=======================================================================");
            logger.error("CRITICAL: DATABASE CONNECTION FAILURE DETECTED ON STARTUP!");
            logger.error("Could not establish connection to: {}", url);
            logger.error("SQL State: {}", e.getSQLState());
            logger.error("Error Code: {}", e.getErrorCode());
            logger.error("Error Message: {}", e.getMessage());

            String msg = e.getMessage().toLowerCase();
            if (msg.contains("communications") || msg.contains("unknownhostexception") || msg.contains("name does not resolve") || msg.contains("connect timed out")) {
                logger.error("DIAGNOSIS: Network connection issue or DNS host resolution failure.");
                logger.error("1. Check if the database host name is correct.");
                logger.error("2. Check if the database service is running and accepting external connections.");
                logger.error("3. If using Aiven, ensure the service is not paused/suspended.");
            } else if (msg.contains("access denied") || msg.contains("password")) {
                logger.error("DIAGNOSIS: Authentication failure.");
                logger.error("Please double-check your DB_USERNAME and DB_PASSWORD environment variables.");
            } else if (msg.contains("unknown database")) {
                logger.error("DIAGNOSIS: Database name does not exist.");
                logger.error("Please ensure the database exists or '?createDatabaseIfNotExist=true' is appended to the URL.");
            }
            logger.error("=======================================================================");

            // Gracefully terminate the application
            System.exit(1);
        }
    }
}
