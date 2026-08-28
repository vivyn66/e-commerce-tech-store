package com.ecommerce.backend;

import com.ecommerce.backend.config.DatabaseConnectionValidator;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class BackendApplication {

	public static void main(String[] args) {
		SpringApplication app = new SpringApplication(BackendApplication.class);
		app.addInitializers(new DatabaseConnectionValidator());
		app.run(args);
	}

}