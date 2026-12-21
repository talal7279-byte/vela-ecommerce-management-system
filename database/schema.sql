-- ============================================================================
-- VELA E-COMMERCE MANAGEMENT SYSTEM - COMBINED MYSQL SCHEMA
-- Includes Migration 001 (Exact 16 ERD Tables) + Migration 002 (Extensions)
-- Usage: mysql -u root -p < database/schema.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS vela_ecommerce
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vela_ecommerce;

SOURCE migrations/001_erd_schema.sql;
SOURCE migrations/002_app_extensions.sql;
