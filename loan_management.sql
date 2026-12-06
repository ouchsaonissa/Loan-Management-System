-- Schema reference for a NEW MySQL 8 database. No personal data or credentials.
-- The local application can create these tables with Hibernate ddl-auto=update.
-- This file is not an upgrade migration for existing databases.
CREATE TABLE IF NOT EXISTS users (
  id BINARY(16) PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  role ENUM('ADMIN','STAFF','CUSTOMER') NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6) NOT NULL,
  credential_version BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS customers (
  id BINARY(16) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  gender VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone_number VARCHAR(30) NOT NULL,
  address VARCHAR(255) NOT NULL,
  job VARCHAR(100) NOT NULL,
  monthly_income DECIMAL(12,2) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  user_id BINARY(16) UNIQUE,
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS loans (
  id BINARY(16) PRIMARY KEY,
  customer_id BINARY(16) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  term_months INT NOT NULL,
  status ENUM('PENDING','APPROVED','REJECTED','COMPLETED') NOT NULL,
  version BIGINT NOT NULL DEFAULT 0,
  decided_at DATETIME(6),
  decision_reason VARCHAR(1000),
  first_due_date DATE,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_loans_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);
CREATE TABLE IF NOT EXISTS payments (
  id BINARY(16) PRIMARY KEY,
  loan_id BINARY(16) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NOT NULL,
  status ENUM('PAID','UNPAID','LATE') NOT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_payments_loan FOREIGN KEY (loan_id) REFERENCES loans(id)
);
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BINARY(16) PRIMARY KEY,
  token VARCHAR(255) NOT NULL UNIQUE,
  credential_version BIGINT NOT NULL DEFAULT 0,
  expires_at DATETIME(6) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  user_id BINARY(16) NOT NULL,
  CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS record_events (
  id BINARY(16) PRIMARY KEY,
  subject_id BINARY(16) NOT NULL,
  kind VARCHAR(30) NOT NULL,
  actor VARCHAR(100) NOT NULL,
  reason VARCHAR(1000) NOT NULL,
  private_notes VARCHAR(1000),
  before_value LONGTEXT,
  after_value LONGTEXT,
  occurred_at DATETIME(6) NOT NULL,
  INDEX idx_event_subject (subject_id)
);
CREATE TABLE IF NOT EXISTS payment_receipts (
  id BINARY(16) PRIMARY KEY,
  fingerprint VARCHAR(200) NOT NULL,
  response LONGTEXT NOT NULL
);
