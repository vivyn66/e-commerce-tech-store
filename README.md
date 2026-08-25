# Tech & Electronics E-Commerce Platform

A feature-rich, high-performance E-Commerce platform for technology goods. Built with a container-ready **Java 21 + Spring Boot 3.3.3** REST API backend, secure **JWT authentication**, and a premium, responsive **Vanilla HTML5 + CSS3 + ES6 JavaScript** frontend.

---

## 🚀 Architecture Overview

```
                          HTML5 + CSS3 + JavaScript (ES6)
                                       │
                                       ▼ (Fetch API Client)
                           Spring Boot 3.3.3 REST API
                                       │
                                       ▼ (Spring Data JPA)
                                  MySQL Database
```

* **Frontend**: Vanilla static assets optimized for instant delivery via **Vercel**.
* **Backend**: Containerized Spring Boot application deployed via **Render**.
* **Database**: High-availability managed MySQL server hosted via **Aiven**.

---

## 📂 Directory Structure

```
e-Commercep/
├── backend/
│   ├── src/                    # Spring Boot java source code
│   ├── pom.xml                 # Maven dependencies & build configurations
│   └── Dockerfile              # Multi-stage production container build script
├── frontend/
│   ├── index.html              # Main customer portal (product catalog)
│   ├── auth.html               # Sign In & Registration forms
│   ├── cart.html               # Cart grid and Checkout wizard
│   ├── admin.html              # Control Center (Stats, Product/Category/Order lists)
│   ├── css/styles.css          # Premium Dark HSL styling stylesheet
│   └── js/                     # Modular ESM JavaScript files (config.js, api.js, etc.)
├── .env.example                # Local environment secrets blueprint
├── .gitignore                  # Git untracked files definition
└── README.md                   # Setup and run instructions documentation
```

---

## 🔧 Setup & Local Development

### 1. Database Setup
Ensure you have a MySQL server running locally. You can use your preferred database management tool to create a database named `ecommerce_db`.

Alternatively, if you have Docker installed, spin up a database container using:
```bash
docker run --name mysql-db -p 3306:3306 -e MYSQL_DATABASE=ecommerce_db -e MYSQL_ROOT_PASSWORD=rootpassword -d mysql:8.0
```

### 2. Environment Variables configuration
Rename `.env.example` to `.env` in the root folder and verify the variables:
```properties
DB_URL=jdbc:mysql://localhost:3306/ecommerce_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true
DB_USERNAME=root
DB_PASSWORD=rootpassword
JWT_SECRET=your_jwt_secret_key_must_be_at_least_256_bits_long_for_security_reasons_123456
CORS_ALLOWED_ORIGINS=http://localhost:5500,http://127.0.0.1:5500,http://localhost:8080
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin-secure-password
```

> [!NOTE]  
> The application uses a programmatic database seeder. Upon starting, if `ADMIN_USERNAME` and `ADMIN_PASSWORD` env variables are set, a default administrator account with those credentials will be initialized. Sample categories and tech devices will also be seeded if the catalog is empty.

### 3. Build & Start Backend
Set the configured environment variables in your shell, then navigate to the `backend` folder and run:
```bash
# In Windows PowerShell:
$env:DB_URL="jdbc:mysql://localhost:3306/ecommerce_db?createDatabaseIfNotExist=true&useSSL=false"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="rootpassword"
$env:JWT_SECRET="your_jwt_secret_key_must_be_at_least_256_bits_long_for_security_reasons_123456"
$env:CORS_ALLOWED_ORIGINS="http://localhost:5500,http://127.0.0.1:5500,http://localhost:8080"
$env:ADMIN_USERNAME="admin"
$env:ADMIN_PASSWORD="admin-secure-password"

cd backend
mvn spring-boot:run
```

Once running, you can explore and interact with the Swagger/OpenAPI documentation at:
👉 **[http://localhost:8080/swagger-ui/index.html](http://localhost:8080/swagger-ui/index.html)**

### 4. Run Frontend
Serve the static `frontend` files using any local development HTTP server.
For example, if you are using VS Code, use the **Live Server** extension (which runs by default on port `5500`, allowed by CORS out-of-the-box).

Alternatively, serve it using Python:
```bash
cd frontend
python -m http.server 5500
```
Then navigate to **[http://localhost:5500](http://localhost:5500)** to browse the portal.

---

## 🐳 Deployment to Cloud (Vercel & Render)

### Backend Deployment (Render)
1. Commit the code repository to GitHub.
2. Log in to Render and create a new **Web Service**.
3. Point to your GitHub repository and select the root directory as `backend`.
4. Render will automatically detect the `Dockerfile` inside the `backend` directory.
5. In the Render Dashboard, add the following Environment Variables:
   - `DB_URL` (Points to Aiven MySQL URL)
   - `DB_USERNAME`
   - `DB_PASSWORD`
   - `JWT_SECRET`
   - `CORS_ALLOWED_ORIGINS` (Points to your deployed Vercel URL)
   - `ADMIN_USERNAME` (Your secure administrative login)
   - `ADMIN_PASSWORD` (Your secure administrative password)

### Frontend Deployment (Vercel)
1. Deploy the `frontend/` folder directly to Vercel.
2. Once the backend Render Web Service is running, open [config.js](file:///d:/Project/e-Commercep/frontend/js/config.js) and replace the placeholder URL with your Render live API URL.
