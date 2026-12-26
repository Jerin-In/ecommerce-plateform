-- Optional MySQL Schema for XAMPP (phpMyAdmin) / Production
-- Default backend uses SQLite automatically (zero setup required).
-- To switch to MySQL, import this file and set env DB_DRIVER=mysql.

CREATE DATABASE IF NOT EXISTS markethub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE markethub;

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  brand VARCHAR(120) NOT NULL DEFAULT 'MarketHub',
  seller VARCHAR(160) NOT NULL DEFAULT 'MarketHub Official',
  category VARCHAR(100) NOT NULL DEFAULT 'Electronics',
  price INT NOT NULL,
  old_price INT NOT NULL,
  image TEXT NOT NULL,
  rating DECIMAL(3,2) NOT NULL DEFAULT 4.50,
  review_count INT NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 10,
  tag VARCHAR(80) NOT NULL DEFAULT '',
  free_delivery TINYINT(1) NOT NULL DEFAULT 1,
  variants_json JSON,
  description TEXT,
  highlights_json JSON,
  approved TINYINT(1) NOT NULL DEFAULT 1,
  deleted TINYINT(1) NOT NULL DEFAULT 0,
  is_custom TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sellers (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  category VARCHAR(120) NOT NULL DEFAULT 'General',
  rating DECIMAL(3,2) NOT NULL DEFAULT 4.50,
  status ENUM('APPROVED', 'PENDING', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
  joined_at DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(64) PRIMARY KEY,
  transaction_id VARCHAR(80) NOT NULL,
  status VARCHAR(32) NOT NULL,
  method VARCHAR(32) NOT NULL,
  payment_label VARCHAR(160) NOT NULL,
  failure_reason TEXT,
  refund_id VARCHAR(80),
  refunded_at VARCHAR(40),
  subtotal INT NOT NULL,
  shipping INT NOT NULL,
  discount INT NOT NULL DEFAULT 0,
  coupon_code VARCHAR(40),
  total INT NOT NULL,
  items_json JSON NOT NULL,
  delivery_json JSON,
  created_at VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  author VARCHAR(120) NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_reviews_product (product_id)
);

CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(64) PRIMARY KEY,
  `value` TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  action VARCHAR(64) NOT NULL,
  detail TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL
);
