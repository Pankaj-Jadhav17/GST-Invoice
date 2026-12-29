-- GST Invoice Management System - MySQL 8 Schema
CREATE DATABASE IF NOT EXISTS gst_invoice_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE gst_invoice_db;

CREATE TABLE IF NOT EXISTS clients (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    customer_state VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    client_id BIGINT NOT NULL,
    invoice_date DATE NOT NULL,
    taxable_total DECIMAL(15, 2) NOT NULL,
    cgst_total DECIMAL(15, 2) NOT NULL,
    sgst_total DECIMAL(15, 2) NOT NULL,
    igst_total DECIMAL(15, 2) NOT NULL,
    grand_total DECIMAL(15, 2) NOT NULL,
    total_paid DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    balance DECIMAL(15, 2) NOT NULL,
    payment_status VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_invoices_client
        FOREIGN KEY (client_id) REFERENCES clients(id),
    CONSTRAINT chk_invoice_amounts
        CHECK (taxable_total >= 0 AND cgst_total >= 0 AND sgst_total >= 0
               AND igst_total >= 0 AND grand_total >= 0 AND total_paid >= 0 AND balance >= 0),
    CONSTRAINT chk_payment_status
        CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID'))
);

CREATE TABLE IF NOT EXISTS invoice_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_id BIGINT NOT NULL,
    description VARCHAR(255) NOT NULL,
    quantity DECIMAL(12, 2) NOT NULL,
    unit_price DECIMAL(15, 2) NOT NULL,
    gst_rate INT NOT NULL,
    taxable_value DECIMAL(15, 2) NOT NULL,
    cgst_amount DECIMAL(15, 2) NOT NULL,
    sgst_amount DECIMAL(15, 2) NOT NULL,
    igst_amount DECIMAL(15, 2) NOT NULL,
    total_amount DECIMAL(15, 2) NOT NULL,
    CONSTRAINT fk_invoice_items_invoice
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    CONSTRAINT chk_item_values
        CHECK (quantity > 0 AND unit_price > 0 AND gst_rate IN (0, 5, 18, 40))
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_id BIGINT NOT NULL,
    payment_amount DECIMAL(15, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_invoice
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    CONSTRAINT chk_payment_amount
        CHECK (payment_amount > 0)
);
