# GST Invoice Management System

A full-stack **GST Invoice Management System** built for a single shop owner (located in **Maharashtra**) using **React.js + Vite + Tailwind CSS**, **Spring Boot (Java 17, MVC REST API)**, and **MySQL 8**.

The system supports creating multi-item GST invoices, automatic item-wise GST calculation (`CGST/SGST` for Maharashtra vs `IGST` for other states), real-time dashboard summaries backed by MySQL, full/partial payment tracking inside database transactions, and printable tax invoice previews.

---

## 1. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, JavaScript, Tailwind CSS 3, Axios, React Router DOM 6, Lucide React |
| **Backend** | Java 17, Spring Boot 3.3.3, Spring Web, Spring Data JPA, Hibernate ORM, Jakarta Validation, Maven |
| **Database** | MySQL 8 (`gst_invoice_db`), MySQL JDBC Driver (`mysql-connector-j`) |
| **Testing** | JUnit 5, Mockito, Spring Boot Test (`MockMvc`), H2 (MySQL mode for automated tests) |

---

## 2. Application Features

- **Real-Time Invoice Dashboard** — Total amount due, total collected, total billed, unpaid/partial/paid counts computed directly from database records.
- **Invoice Management & Filtering** — Filter invoices by `All`, `Unpaid`, `Partially Paid`, or `Paid`, search by invoice number/customer/state, and delete unpaid invoices with no recorded payments.
- **Dynamic Multi-Item Invoice Creation** — Select existing clients or create new customers inline, auto-generated unique invoice numbers (`INV-YYYY-XXXX`), dynamic item rows with GST rate dropdown (`0%`, `5%`, `18%`, `40%`), and instant live GST previews.
- **Authoritative Backend GST Calculation** — Backend independently recalculates and validates all taxable values, taxes, rounding (`BigDecimal` + `RoundingMode.HALF_UP`), and grand totals.
- **Transactional Payment Tracking** — Record full or partial payments inside a `@Transactional` boundary with pessimistic row locking, automatic balance updates, payment history, and rejection of zero/negative/overpayments.
- **Printable Tax Invoice Preview** — Clean A4 print-ready GST tax invoice layout (`window.print()` hides navigation and payment forms).
- **Client Directory & Settings** — View/add clients with invoice counts and inspect backend-configured shop & GST rules.

---

## 3. Project Folder Structure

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
├── frontend/
│   ├── index.html
│   ├── package.json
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
│       └── main.jsx
├── database/
│   └── schema.sql
├── .env.example
└── README.md
```

---

## 4. Database Setup (MySQL 8)

1. Start MySQL 8.
2. Create the database and tables using the provided schema script (or let Hibernate create tables automatically via `spring.jpa.hibernate.ddl-auto=update`):

```bash
mysql -u root -p < database/schema.sql
```

### Tables & Relationships

- **`clients`** (`id`, `customer_name`, `customer_state`, `created_at`)
- **`invoices`** (`id`, `invoice_number` UNIQUE, `client_id` FK → `clients.id`, `invoice_date`, `taxable_total`, `cgst_total`, `sgst_total`, `igst_total`, `grand_total`, `total_paid`, `balance`, `payment_status`, `created_at`)
- **`invoice_items`** (`id`, `invoice_id` FK → `invoices.id`, `description`, `quantity`, `unit_price`, `gst_rate`, `taxable_value`, `cgst_amount`, `sgst_amount`, `igst_amount`, `total_amount`)
- **`payments`** (`id`, `invoice_id` FK → `invoices.id`, `payment_amount`, `payment_date`, `payment_method`, `created_at`)

Relationships:
- One **client** → many **invoices**
- One **invoice** → many **invoice_items**
- One **invoice** → many **payments**

All monetary columns use `DECIMAL(15, 2)` in MySQL and `BigDecimal` in Java.

---

## 5. Configuration

Copy `.env.example` values into your environment variables before running (never commit real passwords):

```bash
export DB_URL="jdbc:mysql://localhost:3306/gst_invoice_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
export DB_USERNAME="root"
export DB_PASSWORD="your_mysql_password"
export CORS_ALLOWED_ORIGINS="http://localhost:5173"
```

Default shop configuration in `backend/src/main/resources/application.properties`:
- `app.shop.name=Pankaj Business Supplies`
- `app.shop.state=Maharashtra`
- `app.shop.address=Pune, Maharashtra, India`
- `app.shop.gstin=27AABCA1234F1Z5`

---

## 6. Running the Backend

Prerequisites: **Java 17+** and **Maven 3.8+** (or your cached Maven binary).

```bash
cd backend
mvn spring-boot:run
```

Backend runs at: `http://localhost:8080`

---

## 7. Running the Frontend

Prerequisites: **Node.js 18+** and **npm 9+**.

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

To customize the backend API URL, create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

---

## 8. Running Tests

```bash
cd backend
mvn test
```

Automated test suites include:
- `TaxCalculationServiceTest` — Mandatory Maharashtra & Karnataka GST examples, item-wise `HALF_UP` rounding, allowed GST rates (`0, 5, 18, 40`), validation rejections.
- `InvoiceServiceTest` — Multi-item creation, unpaid default status, empty items/negative quantity validation, delete rules.
- `PaymentServiceTest` — Mandatory payment sequence (`₹1,000.00` → reject `₹324.25` → `₹324.24`), zero/negative/overpayment/already-paid rejections.
- `InvoiceFlowIntegrationTest` — End-to-end Spring Boot `MockMvc` REST API test covering GST calculation, payments, status updates, and dashboard summary.

---

## 9. REST API Endpoints

### Invoices
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/invoices` | Create invoice (server calculates GST & totals) |
| `GET` | `/api/invoices?status=` | List invoices (optional filter: `UNPAID`, `PARTIALLY_PAID`, `PAID`) |
| `GET` | `/api/invoices/next-number?date=` | Preview next auto-generated invoice number |
| `GET` | `/api/invoices/{id}` | Get invoice details with items and payments |
| `DELETE` | `/api/invoices/{id}` | Delete an invoice if it has no recorded payments |

### Payments
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/invoices/{id}/payments` | Record full or partial payment |
| `GET` | `/api/invoices/{id}/payments` | Get payment history for an invoice |

### Dashboard & Settings
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Total outstanding, billed, collected, and status counts |
| `GET` | `/api/settings/shop` | Shop profile configuration |

### Clients
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/clients` | Create a client |
| `GET` | `/api/clients` | List all clients with invoice counts |
| `GET` | `/api/clients/{id}` | Get client details |

---

## 10. Mandatory GST Calculation Example

Shop State: **Maharashtra**

| Item | Qty | Unit Price | GST Rate | Taxable Value |
| --- | ---: | ---: | ---: | ---: |
| Visiting cards | 3 | ₹249.50 | 18% | ₹748.50 |
| Paper bags | 10 | ₹42.00 | 5% | ₹420.00 |

### Maharashtra Customer (Intra-State — CGST + SGST)
- Item 1: `748.50 × 9% = 67.365` → **₹67.37** CGST + **₹67.37** SGST
- Item 2: `420.00 × 2.5% = 10.50` → **₹10.50** CGST + **₹10.50** SGST
- Totals: Taxable **₹1,168.50** | CGST **₹77.87** | SGST **₹77.87** | IGST **₹0.00** | **Grand Total: ₹1,324.24**

### Karnataka Customer (Inter-State — IGST)
- Item 1: `748.50 × 18% = 134.73` → **₹134.73** IGST
- Item 2: `420.00 × 5% = 21.00` → **₹21.00** IGST
- Totals: Taxable **₹1,168.50** | CGST **₹0.00** | SGST **₹0.00** | IGST **₹155.73** | **Grand Total: ₹1,324.23**

---

## 11. Mandatory Payment Testing Example

Starting from the Maharashtra invoice (**₹1,324.24**):

1. Pay **₹1,000.00** → Total Paid: **₹1,000.00**, Balance: **₹324.24**, Status: **`PARTIALLY_PAID`**
2. Attempt **₹324.25** → **Rejected (HTTP 400)** — exceeds outstanding balance
3. Pay **₹324.24** → Total Paid: **₹1,324.24**, Balance: **₹0.00**, Status: **`PAID`**

---

## 12. Known Limitations / Notes

- **Reference PDF & Images:** The assignment PDF and three reference images were not present in the workspace directory when this project was generated, so implementation followed the full detailed specification provided in the prompt. If you share the PDF or images, any exact visual or rule differences can be fine-tuned quickly.
- **No Authentication:** By design, the system targets a single shop owner without login or multi-role authorization.
- **Static Shop Settings UI:** Shop profile settings are loaded from backend configuration (`application.properties` / environment variables) and displayed read-only on the Settings page.
