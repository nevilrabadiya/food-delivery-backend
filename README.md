# Food Delivery Catalog & Orders Microservice (Phase 1)

This NestJS microservice is part of an enterprise-grade, distributed food delivery platform. It manages authentication, role-based access control, restaurant catalog retrieval (with full Swiggy UI compatibility), and order placement.

---

## 🛠 Tech Stack

*   **Framework:** NestJS (TypeScript, Express)
*   **Database ORM:** Prisma 7.x (Pure WASM runtime + `@prisma/adapter-pg` driver adapter)
*   **Database:** PostgreSQL
*   **Authentication:** Passport JWT (`@nestjs/jwt`, `@nestjs/passport`)
*   **Media Hosting:** Cloudinary (Dynamic logo & menu images)
*   **API Documentation:** Swagger UI (Interactive API sandbox)

---

## ⚙️ Environment Configuration

Create a `.env` file in the root directory:

```env
# Port the microservice runs on
PORT=3000

# Secret key for JWT tokens
JWT_SECRET=super-secret-key-change-in-production

# PostgreSQL Connection String (e.g. local instance or connection pooler)
DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"

# Cloudinary credentials for media delivery
CLOUDINARY_URL=cloudinary://964929134826477:Q0JWC7j6IcTvG6bDORl0iSzITuA@is0mqjqq
```

> [!NOTE]
> Environment variables from `.env` are loaded immediately at application startup inside `src/main.ts` via `import 'dotenv/config'`. This guarantees database connection strings are parsed correctly before the Driver Adapter is initialized.

---

## 📖 Interactive API Documentation (Swagger UI)

We use Swagger to provide self-documenting, interactive OpenAPI specifications. You can directly browse, test, and execute requests on all APIs:

*   **Swagger URL:** [http://localhost:3000/api](http://localhost:3000/api)

### How to Test Secure Endpoints:
1.  Navigate to [http://localhost:3000/api](http://localhost:3000/api) in your browser.
2.  Expand **Auth** -> `/auth/register` to register a new user, or `/auth/login` if you already have one.
3.  Execute the login request to obtain an `accessToken` from the JSON response.
4.  Scroll to the top of the page, click the green **Authorize** button, paste the `accessToken` into the input field, and click **Authorize**.
5.  All protected endpoints (e.g. `POST /orders` for `CUSTOMER` role) will now automatically pass the Bearer Token. Swagger is configured with *Authorization Persistence*, meaning you don't need to re-authorize after page reloads.

---

## 🚀 Database Setup & Migrations

### 1. Apply Schema Migrations
To run existing migrations and sync your database schema, run:
```bash
npx prisma db push
```

### 2. Seed Initial Database Content
We have configured a seed script to populate initial restaurant owners, customers, and active restaurants using real Cloudinary image IDs (e.g., `Chateau_SpreadOfDishes_temp_mgqmse`).
```bash
npx prisma db seed
```

---

## 🏃 Running the Application

```bash
# Install dependencies
npm install

# Start in development watch mode
npm run start:dev

# Build production bundle
npm run build

# Start production server
npm run start:prod
```

---

## 📡 API Endpoints Summary

### 🔐 Authentication (`AuthModule`)
*   `POST /auth/register` - Create user accounts (`CUSTOMER`, `RESTAURANT_OWNER`, `DRIVER`).
*   `POST /auth/login` - Authenticate credentials and return JWT bearer token.

### 🍕 Restaurant Catalog (`RestaurantModule`)
*   `GET /restaurants` or `GET /listRestaurants` - Retrieve active restaurants mapped to Swiggy nested node schema.
*   `GET /restaurants/:id/menu` or `GET /listRestaurantMenu/:id` - Fetch restaurant menu items grouped by categories.

### 🛒 Ordering Logic (`OrderModule`)
*   `POST /orders` - Place order (requires JWT Bearer token + `CUSTOMER` role).
    *   **Validations applied:** Multi-restaurant checks, server-side pricing from DB, and atomic `$transaction` rollback.
