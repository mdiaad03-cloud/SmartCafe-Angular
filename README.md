<div align="center">

# ☕ Smart Cafe — Angular Edition

### QR Table Ordering · Real-Time Shared Cart · Barista Dashboard

[![Java](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Angular](https://img.shields.io/badge/Angular-14.2-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![RxJS](https://img.shields.io/badge/RxJS-7.5-B7178C?style=for-the-badge&logo=reactivex&logoColor=white)](https://rxjs.dev/)
[![SQL Server](https://img.shields.io/badge/SQL%20Server-Database-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)](https://www.microsoft.com/en-us/sql-server)
[![Node](https://img.shields.io/badge/Node-16%20(Angular%20CLI%2014)-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![JUnit 5](https://img.shields.io/badge/Maven%20Tests-20%2F20%20Passing-25A162?style=for-the-badge&logo=junit5&logoColor=white)](https://junit.org/junit5/)
[![Karma](https://img.shields.io/badge/Karma%2FJasmine-6%2F6%20Passing-6E9F18?style=for-the-badge&logo=jasmine&logoColor=white)](https://karma-runner.github.io/)

**A full-stack cafe ordering platform where guests scan a table QR code, order together on one shared cart, pay (mock) and track the order — while admins manage orders, tables and printable QR codes from a JWT-protected dashboard.**

This is a port of the original [React edition](https://github.com/mdiaad03-cloud/SmartCafe) to **Angular 14** (NgModules, services, `HttpClient`, router guards), paired with a simplified Spring Boot backend.

[Architecture](#-system-architecture) •
[Order Flow](#-qr-to-order-flow) •
[Changes vs. React](#-what-changed-vs-the-react-edition) •
[API Reference](#-rest-api-reference) •
[Quick Start](#-quick-start) •
[Testing](#-testing--verification)

</div>

---

## 🏗️ System Architecture

The Angular single-page app talks to one stateless Spring Boot REST backend. In development, `proxy.conf.js` forwards `/api` to the backend so no CORS setup is needed in the browser.

```mermaid
flowchart TB
    subgraph Clients["Frontend — Angular 14 SPA"]
        Guest["📱 Guest<br/>QR Scanner (jsQR) · Menu + Category Filter + Search · Shared Cart · Order Tracking"]
        Admin["🖥️ Admin<br/>Login · Dashboard · QR Generator (qrcode)"]
    end

    Proxy["🔀 Dev Proxy<br/>proxy.conf.js → /api"]

    subgraph API["Backend API — Spring Boot 4.2.0 (Java 17)"]
        Controllers["7 REST Controllers<br/>Auth · Category · MenuItem · Table · TableSession · CartItem · Order"]
        Security["JWT Filter + Security Config<br/>GlobalExceptionHandler (4xx JSON)"]
    end

    subgraph Storage["Persistence Layer"]
        MSSQL[("🗄️ SQL Server<br/>Development")]
        H2[("🧪 H2 In-Memory<br/>Tests")]
    end

    Guest -->|HttpClient · cart polling every 3s| Proxy
    Admin -->|HttpClient · dashboard polling every 5s| Proxy
    Proxy --> Security
    Security --> Controllers
    Controllers --> MSSQL
    Controllers -.->|Test override| H2
```

---

## 🔄 QR-to-Order Flow

```mermaid
sequenceDiagram
    actor Guest as 👥 Table Guests
    participant App as 🅰️ Angular App
    participant API as 🍃 Spring Boot API
    actor Admin as 👨‍🍳 Admin Dashboard

    Guest->>App: Scan table QR (camera / image upload) or pick a table number
    App->>API: GET /api/tables/{qrToken}
    API-->>App: CafeTable
    App->>API: POST /api/session/start/{tableId}
    API-->>App: Active TableSession

    loop Guests at the same table (3s sync)
        Guest->>App: Enter name, tap "+" on menu items
        App->>API: POST /api/cart/add/{sessionId}/{menuItemId}?quantity=1&addedBy=Name
        App->>API: GET /api/cart/{sessionId}
    end

    Guest->>App: Send order
    App->>API: POST /api/orders/create/{tableId}
    API-->>App: Order (PENDING, UNPAID, total incl. 12% service)
    App->>App: Navigate to /order/{orderId}
    Guest->>App: Choose payment method (mock)
    App->>API: POST /api/orders/{orderId}/pay?method=...
    Admin->>API: PUT /api/orders/{orderId}/status?status=...
    API-->>App: Updated status shown to the guest
```

---

## 🆚 What Changed vs. the React Edition

| Area | React edition ([SmartCafe](https://github.com/mdiaad03-cloud/SmartCafe)) | Angular edition (this repo) |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite 8 + Tailwind v4 + Axios | Angular 14 NgModules + `HttpClient`/RxJS + plain CSS |
| **Table bookings** | Full booking flow + dashboard list | Removed (frontend & backend) for simplicity |
| **Admin login** | Email + password | Username (or email) + password; the response also returns `username` |
| **Arabic text** | `VARCHAR` columns | `NVARCHAR` migration script `smartcafe/sql/arabic-names.sql` for names/notes |
| **Table selection** | QR scan | QR scan (camera/upload via jsQR) **or** pick a table number + copy link |
| **Offline preview** | — | Falls back to a local preview menu & local cart (max 10 items) when the API is down |
| **Tests** | 26 Maven + 39 Vitest | 20 Maven (H2) + 6 Karma/Jasmine |

---

## ✨ Key Features

| Feature | Details |
| :--- | :--- |
| 📷 **QR Scanner** | Scan a table QR with the camera or an uploaded image (`jsQR`), or simply pick a table number and copy its link. |
| 👥 **Shared Table Cart** | Every guest at a table joins the same active `TableSession`; items are grouped by `addedBy` and synced by polling every 3 seconds. |
| 🏷️ **Menu, Filter & Search** | Category filter pills with instant text search over the menu. |
| 🧮 **12% Service Charge** | Computed server-side when the order is created and mirrored in the cart so totals match. |
| 💳 **Mock Payment** | Choose a payment method on the order page; the order flips to `PAID` and stores the method. |
| 📡 **Order Tracking** | `/order/:orderId` shows live status as the admin moves the order along. |
| 🔐 **JWT Admin Dashboard** | Stateless JWT, BCrypt-hashed passwords, route guards on `/dashboard` and `/dashboard/qr`; the admin is seeded from environment variables. |
| 🖨️ **QR Generator** | Create tables and print QR codes (`qrcode`, lazy-loaded). |
| 🌐 **Offline Preview** | Local preview menu and local cart (max 10 items) when the API is unreachable. |
| 🛡️ **Clean 4xx Errors** | `GlobalExceptionHandler` returns structured JSON errors instead of raw `500`s. |

---

## 📱 App Screens

| Route | Guard | Screen |
| :--- | :---: | :--- |
| `/` | — | Menu (preview / browse) |
| `/table/:qrToken` | — | Table menu + shared cart |
| `/order/:orderId` | — | Order tracking + mock payment |
| `/admin/login` | — | Admin login |
| `/dashboard` | 🔒 | Orders, tables and end-session controls |
| `/dashboard/qr` | 🔒 | Create tables & print QR codes |
| `**` | — | Not found |

---

## 🗄️ Database Schema

Entities are mapped with Spring Data JPA / Hibernate. Field names below follow the model classes in `smartcafe/src/main/java/com/smartcafe/smartcafe/model/`.

```mermaid
erDiagram
    CATEGORY ||--o{ MENU_ITEM : contains
    CAFE_TABLE ||--o{ TABLE_SESSION : hosts
    TABLE_SESSION ||--o{ CART_ITEM : holds
    TABLE_SESSION ||--o{ ORDERS : places
    MENU_ITEM ||--o{ CART_ITEM : referenced_in
    MENU_ITEM ||--o{ ORDER_ITEM : ordered_in
    ORDERS ||--o{ ORDER_ITEM : includes

    APP_USERS {
        int id PK
        string name
        string username UK
        string email UK
        string password
        string role
    }
    CATEGORY {
        int id PK
        string name
    }
    MENU_ITEM {
        int id PK
        string name
        double price
        string image
        boolean available
        int category_id FK
    }
    CAFE_TABLE {
        int id PK
        int number
        int seats
        string qr_token UK
        string status
    }
    TABLE_SESSION {
        int id PK
        string status
        datetime created_at
        int table_id FK
    }
    CART_ITEM {
        int id PK
        int quantity
        string note
        string added_by
        int session_id FK
        int menu_item_id FK
    }
    ORDERS {
        int id PK
        double total
        string status
        datetime created_at
        string payment_status
        string payment_method
        int session_id FK
    }
    ORDER_ITEM {
        int id PK
        int quantity
        double unit_price
        int order_id FK
        int menu_item_id FK
    }
```

---

## 🔌 REST API Reference

Base URL: `http://localhost:8080` (in the browser, requests go through the dev proxy at `/api`). Admin endpoints require `Authorization: Bearer <token>`.

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/login` | Public | Sign in with username (or email) + password; returns JWT, role and `username` |
| `GET` | `/api/auth/me` | Authenticated | Current admin identity and role |

### Menu & Categories
| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/category/getAllCategories` | Public | List all categories |
| `POST` | `/api/category/addCategory` | `ADMIN` | Create a category |
| `POST` | `/api/item/addnewItem` | `ADMIN` | Create a menu item |
| `GET` | `/api/item/getAllCategories` | Public | List all menu items (legacy endpoint name) |
| `GET` | `/api/item/category/{categoryId}` | Public | Menu items of one category |

### Tables & Sessions
| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/tables` | Public | List all tables |
| `GET` | `/api/tables/{qrToken}` | Public | Resolve a table by its QR token |
| `POST` | `/api/tables/addTable` | `ADMIN` | Add a table (QR token auto-generated) |
| `POST` | `/api/session/start/{tableId}` | Public | Start or reuse the active session of a table |
| `GET` | `/api/session/active/{tableId}` | Public | Get the active session of a table |
| `PUT` | `/api/session/end/{tableId}` | `ADMIN` | End the active session |

### Cart & Orders
| Method | Endpoint | Access | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/cart/add/{sessionId}/{menuItemId}?quantity&addedBy` | Public | Add an item to the shared cart |
| `GET` | `/api/cart/{sessionId}` | Public | List the shared cart items |
| `DELETE` | `/api/cart/remove/{itemId}` | Public | Remove a cart item |
| `POST` | `/api/orders/create/{tableId}` | Public | Turn the cart into an order (total = subtotal + 12% service) |
| `GET` | `/api/orders` | Public | List all orders |
| `GET` | `/api/orders/{orderId}/items` | Public | Line items of an order |
| `PUT` | `/api/orders/{orderId}/status?status` | `ADMIN` | Update the order status |
| `POST` | `/api/orders/{orderId}/pay?method` | Public | Mark the order paid (mock) |

---

## ⚙️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Angular 14.2 (NgModules, router guards), TypeScript 4.7, RxJS 7.5, `HttpClient`, plain CSS |
| **QR Tooling** | `jsqr` (decode camera frames / images), `qrcode` (generate QR codes) — both lazy-loaded |
| **Backend** | Java 17, Spring Boot 4.2.0, Spring Security (stateless JWT, BCrypt), Spring Data JPA, Lombok |
| **Database** | SQL Server (development), H2 in-memory (tests) |
| **Tooling** | Maven wrapper (`mvnw.cmd`), Angular CLI 14, Node 16, dev proxy (`proxy.conf.js`) |
| **QA** | JUnit 5, Spring MockMvc, Karma + Jasmine |

---

## 📁 Project Structure

```text
SmartCafe-Angular/
├── smartcafe/                              # Spring Boot 4.2.0 backend (Java 17)
│   ├── Dockerfile
│   ├── pom.xml
│   ├── sql/
│   │   └── arabic-names.sql                # NVARCHAR migration for Arabic names/notes
│   └── src/
│       ├── main/
│       │   ├── java/com/smartcafe/smartcafe/
│       │   │   ├── config/                 # SecurityConfig, JwtAuthFilter, CorsConfig, AdminSeeder,
│       │   │   │                           # ProdDataSeeder, GlobalExceptionHandler
│       │   │   ├── controller/             # Auth, Category, MenuItem, Table, TableSession, CartItem, Order
│       │   │   ├── model/                  # JPA entities + Role enum
│       │   │   ├── repository/             # Spring Data JPA repositories
│       │   │   └── service/                # Interfaces, implementations, JwtService
│       │   └── resources/
│       │       └── application.properties.example
│       └── test/                           # 20 JUnit 5 unit & H2 integration tests
└── smartcafe-angular/                      # Angular 14 frontend
    ├── SMART-CAFE.md                       # Arabic developer notes
    ├── angular.json
    ├── karma.conf.js
    ├── package.json
    ├── proxy.conf.js                       # /api → backend (BACKEND_URL override)
    └── src/app/
        ├── components/                     # navbar, product-card, scanner
        ├── pages/                          # menu, order, login, dashboard, qr, not-found
        └── services/                       # api, auth, cart, storage, photos
```

---

## 🚀 Quick Start

### Prerequisites
- **JDK 17**
- **SQL Server** running locally with a database for Smart Cafe
- **Node 16.x** — [fnm](https://github.com/Schniz/fnm) is recommended (Angular CLI 14 does not officially support newer Node versions)

### 1. Run the Backend (`http://localhost:8080`)
```powershell
cd smartcafe
Copy-Item src/main/resources/application.properties.example src/main/resources/application.properties
# Edit application.properties with your SQL Server credentials

$env:ADMIN_USERNAME = "your-admin-username"
$env:ADMIN_EMAIL    = "your-admin-email"
$env:ADMIN_PASSWORD = "your-admin-password"
$env:APP_JWT_SECRET = "your-long-random-jwt-secret"

.\mvnw.cmd spring-boot:run
```

Optional: for Arabic names/notes on an **existing** database, run `smartcafe/sql/arabic-names.sql` once to convert the columns to `NVARCHAR`.

### 2. Run the Frontend (`http://localhost:4200`)
```powershell
cd smartcafe-angular
fnm env --shell powershell | Out-String | Invoke-Expression
fnm use 16
npm ci
npm start
```

The dev proxy forwards `/api` to `http://127.0.0.1:8080`; override it with `$env:BACKEND_URL`.

> [!IMPORTANT]
> - In production, set a strong `APP_JWT_SECRET` — the in-code default is for development only.
> - Serve `index.html` for unknown routes (SPA fallback) and route `/api` to the backend.
> - Camera QR scanning needs **HTTPS** or `localhost`; otherwise upload a QR image instead.

---

## 🧪 Testing & Verification

### Backend — `20 / 20` Passing (Maven + H2)
```powershell
cd smartcafe
.\mvnw.cmd test
```
Tests run against an in-memory H2 database via `@TestPropertySource`.

| Test class | Tests |
| :--- | :---: |
| `OrderEndpointsIntegrationTest` | 1 |
| `ProdDataSeederTest` | 1 |
| `CartItemServiceImplTest` | 4 |
| `OrderServiceCafeMethodsTest` | 4 |
| `OrderServiceImplTest` | 3 |
| `TableSessionServiceImpTest` | 4 |
| `SmartcafeApplicationTests` | 1 |
| `SmartCafeFlowIntegrationTest` | 1 |
| `TableAndPaymentIntegrationTest` | 1 |

### Frontend — `6 / 6` Passing (Karma/Jasmine)
```powershell
cd smartcafe-angular
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```
The production build has an initial bundle of about 370 kB (about 98 kB transferred); `jsqr` and `qrcode` are lazy-loaded.

---

## 🛠️ Troubleshooting

- **`@types/node` error with TypeScript 4.7?** `@types/node` is pinned to `16.18.126` in `package.json`; use `npm ci` rather than upgrading it.
- **Arabic text shows as `???`?** The columns must be `NVARCHAR` — run `smartcafe/sql/arabic-names.sql` once on your existing database.
- **`401` on the dashboard?** Your admin token is missing or expired — sign in again at `/admin/login`.
- **Camera does not open?** Browsers only allow camera access on HTTPS or `localhost`. Otherwise upload a QR image in the scanner.

---

## 📸 Image & Third-Party Attributions

- Studio coffee & blended drink renders (`iced-spanish-latte.jpg`, `caramel-macchiato.jpg`, `caramel-frappuccino.jpg`, `mocha-frappuccino.jpg`, `v60-ethiopian-guji.jpg`, `karkadeh-berry-cooler.jpg`): AI-generated editorial studio assets.
- Real cafe & bakery photography sourced from [Wikimedia Commons](https://commons.wikimedia.org/):
  - `double-espresso.jpg` (*Crema espresso Akha Ama*)
  - `cappuccino.jpg` (*Cafè tallat amb latte art*)
  - `cold-brew.jpg` (*Maple Cream Cold Brew*)
  - `iced-matcha-latte.jpg`, `fresh-mango-cooler.jpg`, `iced-americano.jpg`, `default-drink.jpg`
  - `chai-tea-latte.jpg`, `strawberry-refresher.jpg`, `butter-croissant.jpg`, `chocolate-muffin.jpg`

---

## 👥 Team (DEPI CAI5_SWD2_S6)

| Member | Role |
|---|---|
| Mohamed Diaa ElDin Samy | Backend and deployment |
| Youssef Khaled Mohamed | Frontend |
| Ahmed Nasr Mohamed | Frontend |
| Ahmed Abdallah Ali | Frontend, documentation and presentation |

Supervisor: Eng. Ezz Aldin Mohamed

---
