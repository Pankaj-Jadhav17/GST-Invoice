# GST Invoice Management System

## Overview

The **GST Invoice Management System** is a full-stack web application for a single shop owner (default base state: **Maharashtra**). It is built with **Spring Boot** (Java 17 REST API), **React** (Vite + Tailwind CSS), and **MySQL 8**.

With this app, you can manage clients, create multi-item GST invoices, automatically calculate **CGST/SGST** (same state) or **IGST** (different state), record full or partial payments, view live dashboard totals, and print invoices.

---

## Features

- **Dashboard Summary** — Shows total amount due, total collected, total billed, and counts for unpaid, partially paid, and paid invoices straight from MySQL.
- **Invoice List, Search & Filters** — Filter invoices by status (`All`, `Unpaid`, `Partially Paid`, `Paid`), search by invoice number, customer name, or state, and delete invoices that have no recorded payments.
- **Create Multi-Item Invoices** — Pick an existing client or enter a new customer directly. Invoice numbers are auto-generated per year (`INV-YYYY-XXXX`). Add or remove item rows with GST rate options (`0%`, `5%`, `18%`, `40%`) and see a live tax preview.
- **Backend GST Calculation** — The Spring Boot backend always recalculates taxable amounts, CGST, SGST, IGST, and grand totals using Java `BigDecimal` with `RoundingMode.HALF_UP` (2 decimal places).
- **Payment Tracking** — Record full or partial payments (`UPI`, `Bank Transfer`, `Cash`, `Card`, `Cheque`) inside a database transaction with pessimistic row locking (`findByIdForUpdate`). Zero, negative, more-than-two-decimal, overpayment, and already-paid requests are rejected.
- **Print Invoice View** — Print a clean invoice layout from the invoice details page (`window.print()` hides the navigation and extra controls).
- **Clients & Settings Pages** — View and add clients (with invoice counts), and view the shop profile and GST rules loaded from the backend.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Java 17, Spring Boot 3.3.13, Spring Web, Spring Data JPA, Hibernate, Jakarta Validation, Maven |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Axios, React Router DOM 6, Lucide React |
| **Database** | MySQL 8 (`gst_invoice_db`), `mysql-connector-j` 8.2.0 |
| **Testing** | JUnit 5, Mockito, Spring Boot Test (`MockMvc`), H2 (MySQL compatibility mode) |

---

## Project Structure

```text
GST-Invoice/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/invoice/
│       │   ├── InvoiceApplication.java
│       │   ├── config/
│       │   │   └── CorsConfig.java
│       │   ├── controller/
│       │   │   ├── ClientController.java
│       │   │   ├── DashboardController.java
│       │   │   ├── InvoiceController.java
│       │   │   └── PaymentController.java
│       │   ├── dto/
│       │   ├── entity/
│       │   │   ├── Client.java
│       │   │   ├── Invoice.java
│       │   │   ├── InvoiceItem.java
│       │   │   └── Payment.java
│       │   ├── enums/
│       │   │   ├── GstRate.java
│       │   │   └── PaymentStatus.java
│       │   ├── exception/
│       │   ├── repository/
│       │   └── service/
│       │       ├── ClientService.java
│       │       ├── DashboardService.java
│       │       ├── InvoiceService.java
│       │       ├── PaymentService.java
│       │       └── TaxCalculationService.java
│       ├── main/resources/
│       │   └── application.properties
│       └── test/
│           ├── java/com/invoice/
│           │   ├── InvoiceFlowIntegrationTest.java
│           │   └── service/
│           │       ├── InvoiceServiceTest.java
│           │       ├── PaymentServiceTest.java
│           │       └── TaxCalculationServiceTest.java
│           └── resources/
│               └── application-test.properties
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/
│       │   ├── axiosConfig.js
│       │   ├── clientApi.js
│       │   ├── dashboardApi.js
│       │   ├── invoiceApi.js
│       │   └── paymentApi.js
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── Clients.jsx
│       │   ├── CreateInvoice.jsx
│       │   ├── Dashboard.jsx
│       │   ├── InvoiceDetails.jsx
│       │   ├── InvoiceList.jsx
│       │   └── Settings.jsx
│       ├── utils/
│       │   ├── constants.js
│       │   ├── formatters.js
│       │   └── gstCalculator.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── database/
│   └── schema.sql
└── README.md
```

---

## Prerequisites

- **Java 17**
- **Maven**
- **Node.js** and **npm**
- **MySQL 8**

---

## Setup Steps

### 1. Set up the MySQL database

Start your MySQL 8 server, then run the schema script to create the `gst_invoice_db` database and tables:

```bash
mysql -u root -p < database/schema.sql
```

You can also let Hibernate create or update tables automatically because `backend/src/main/resources/application.properties` uses `spring.jpa.hibernate.ddl-auto=update`.

Main tables in `gst_invoice_db`:
- `clients` — customer name and state
- `invoices` — invoice number (unique), client reference, date, tax totals, grand total, total paid, balance, and payment status (`UNPAID`, `PARTIALLY_PAID`, `PAID`)
- `invoice_items` — line items linked to an invoice (`quantity`, `unit_price`, `gst_rate`, tax amounts, total)
- `payments` — payment records linked to an invoice (`payment_amount`, `payment_date`, `payment_method`)

Money columns use `DECIMAL(15, 2)` in MySQL.

### 2. Configure backend environment variables

`backend/src/main/resources/application.properties` requires the database environment variables below. Spring Boot does not load a `.env` file automatically, so export them in your terminal (or set them in your IDE) before starting the backend:

```bash
export SERVER_PORT="8080"
export DB_URL="jdbc:mysql://localhost:3306/gst_invoice_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"
export CORS_ALLOWED_ORIGINS="http://localhost:5173"
```

Optional shop profile variables (used on invoices and the Settings page):

```bash
export SHOP_NAME="Your Business Name"
export SHOP_STATE="Maharashtra"
export SHOP_ADDRESS="Your City, State, India"
export SHOP_GSTIN="your_gstin"
```

> Do not commit real passwords or secrets. `.env`, `frontend/.env`, and `backend/.env` are already listed in `.gitignore`.

### Deploy the backend on Render

The backend requires a reachable **MySQL 8** database. Render's web service does not provide a local MySQL server, and a `localhost` database URL refers to the web-service container itself. Provision MySQL with a provider reachable from Render, then add these variables under the Render web service's **Environment** settings:

- `DB_URL` — full JDBC URL, for example `jdbc:mysql://<host>:<port>/<database>?useSSL=true&serverTimezone=UTC` (use the host, port, and TLS options supplied by your MySQL provider; do not use `localhost`).
- `DB_USERNAME` — database user.
- `DB_PASSWORD` — database password.
- `CORS_ALLOWED_ORIGINS` — deployed frontend origin.

Ensure the database is running, its network/firewall allows connections from Render, and the database already exists. The app intentionally fails during configuration if the required database variables are missing instead of attempting an unreachable local database. Render's managed PostgreSQL is not a drop-in replacement for this MySQL configuration.

### 3. Configure the frontend (optional)

By default, the frontend calls `http://localhost:8080/api`. If your backend runs on a different URL, create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

---

## Commands to Run

### Run the backend

From the project root:

```bash
cd backend
mvn spring-boot:run
```

The backend API starts at `http://localhost:8080`.

### Run the frontend

In a new terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

The frontend starts at `http://localhost:5173`.

Other frontend commands:

```bash
npm run build    # Build production files into frontend/dist
npm run preview  # Preview the production build locally
```

### Run backend tests

Tests use an in-memory H2 database in MySQL mode, so MySQL does not need to be running:

```bash
cd backend
mvn test
```

Test classes:
- `TaxCalculationServiceTest` — Maharashtra & Karnataka GST examples, rounding, allowed GST rates (`0%`, `5%`, `18%`, `40%`), and validation errors
- `InvoiceServiceTest` — multi-item invoice creation, validation rules, and delete rules
- `PaymentServiceTest` — partial/full payment flow, overpayment rejection, zero/negative amounts, and already-paid invoice rejection
- `InvoiceFlowIntegrationTest` — end-to-end `MockMvc` test across invoices, payments, and dashboard summary

---

## Frontend Pages

| Route | Page | Description |
| --- | --- | --- |
| `/` | Dashboard | Summary cards, status tabs, search, and invoice table |
| `/invoices` | Invoice List | All invoices with status filters and search |
| `/invoices/new` | Create Invoice | Create a multi-item invoice with live GST preview |
| `/invoices/:id` | Invoice Details | Full invoice view, print button, payment form, and payment history |
| `/clients` | Clients | List clients with invoice counts and add a new client |
| `/settings` | Settings | Read-only view of shop profile and GST calculation rules |

---

## REST API Endpoints

### Invoices
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/invoices` | Create an invoice (backend calculates GST and totals) |
| `GET` | `/api/invoices?status=` | List invoices (optional filter: `UNPAID`, `PARTIALLY_PAID`, `PAID`) |
| `GET` | `/api/invoices/next-number?date=` | Preview the next auto-generated invoice number |
| `GET` | `/api/invoices/{id}` | Get one invoice with its items and payments |
| `DELETE` | `/api/invoices/{id}` | Delete an invoice if it has no recorded payments |

### Payments
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/invoices/{id}/payments` | Record a full or partial payment |
| `GET` | `/api/invoices/{id}/payments` | List all payments for an invoice |

### Dashboard & Settings
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Get totals and invoice counts by payment status |
| `GET` | `/api/settings/shop` | Get shop profile details from backend config |

### Clients
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/clients` | Create a new client |
| `GET` | `/api/clients` | List all clients with invoice counts |
| `GET` | `/api/clients/{id}` | Get one client by ID |

---

## GST & Payment Examples (Covered by Tests)

With shop state **Maharashtra**:

| Item | Qty | Unit Price | GST Rate | Taxable Value |
| --- | ---: | ---: | ---: | ---: |
| Visiting cards | 3 | ₹249.50 | 18% | ₹748.50 |
| Paper bags | 10 | ₹42.00 | 5% | ₹420.00 |

- **Maharashtra customer (CGST + SGST):** Taxable `₹1,168.50`, CGST `₹77.87`, SGST `₹77.87`, IGST `₹0.00`, Grand Total **`₹1,324.24`**
- **Karnataka customer (IGST):** Taxable `₹1,168.50`, CGST `₹0.00`, SGST `₹0.00`, IGST `₹155.73`, Grand Total **`₹1,324.23`**

Payment sequence on the Maharashtra invoice (`₹1,324.24`):
1. Pay `₹1,000.00` → Paid: `₹1,000.00`, Balance: `₹324.24`, Status: `PARTIALLY_PAID`
2. Try paying `₹324.25` → Rejected (HTTP 400, exceeds remaining balance)
3. Pay `₹324.24` → Paid: `₹1,324.24`, Balance: `₹0.00`, Status: `PAID`

---

## Notes

- **No Login / Authentication:** This app is built for a single shop owner and has no user accounts or login flow.
- **Read-Only Settings Page:** Shop details are displayed from backend configuration (`application.properties` or environment variables) and cannot be edited from the UI.
- **Frontend Preview Base State:** `frontend/src/utils/constants.js` currently sets `SHOP_STATE = 'Maharashtra'` for live invoice previews. If you change `SHOP_STATE` on the backend, update this constant too so previews match. The backend always remains the source of truth when saving.
- **Multiple CORS Origins:** `CORS_ALLOWED_ORIGINS` accepts a comma-separated list of origins (default: `http://localhost:5173`).
