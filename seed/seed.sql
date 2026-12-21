-- ============================================================================
-- VELA E-COMMERCE MANAGEMENT SYSTEM - SQL SEED DATA REFERENCE
-- NOTE: For real bcrypt password hashes, run `npm run db:seed` (database/seed.ts).
-- This SQL file documents the sample relational dataset across all 16 tables.
-- ============================================================================

USE vela_ecommerce;

INSERT IGNORE INTO CATEGORY (CATEGORY_ID, CAT_NAME, CAT_DESC, CAT_SLUG, CAT_ACTIVE) VALUES
  (1, 'Audio & Sound', 'Studio-grade headphones, wireless speakers, and desk acoustics.', 'audio-sound', 1),
  (2, 'Workspace & Desk', 'Minimalist mechanical keyboards, lighting, and ergonomic accessories.', 'workspace-desk', 1),
  (3, 'Home & Living', 'Architectural ceramicware, smart lamps, and tactile everyday goods.', 'home-living', 1),
  (4, 'Carry & Travel', 'Weatherproof backpacks, leather organizers, and modular travel kits.', 'carry-travel', 1),
  (5, 'Timepieces', 'Precision automatic and sapphire-crystal minimalist watches.', 'timepieces', 1),
  (6, 'Smart Tech', 'Compact power stations, GaN chargers, and ambient home sensors.', 'smart-tech', 1);

INSERT IGNORE INTO WAREHOUSE (WAREHOUSE_ID, WH_NAME, WH_CITY, WH_PHONE, WH_CAPACITY, WH_MANAGER) VALUES
  (1, 'Central Fulfillment Hub', 'Karachi', '+92-21-555-0140', 25000, 'Tariq Mahmood'),
  (2, 'Northern Distribution Center', 'Lahore', '+92-42-555-0188', 18000, 'Nadia Qureshi'),
  (3, 'Capital Express Depot', 'Islamabad', '+92-51-555-0192', 9500, 'Bilal Ahmed');

INSERT IGNORE INTO SUPPLIER (SUPPLIER_ID, SUP_NAME, SUP_CONTACT, SUP_EMAIL, SUP_PHONE, SUP_COUNTRY) VALUES
  (1, 'Nordic Acoustic Labs', 'Henrik Lind', 'orders@nordicacoustic.example', '+46-8-555-0112', 'Sweden'),
  (2, 'Kyoto Craft Foundry', 'Kenji Sato', 'supply@kyotocraft.example', '+81-75-555-0144', 'Japan'),
  (3, 'Meridian Electronics', 'Elena Rostova', 'b2b@meridianelec.example', '+49-30-555-0167', 'Germany'),
  (4, 'Atlas Textile Co.', 'Omar Farooq', 'trade@atlastextile.example', '+92-21-555-0231', 'Pakistan');

INSERT IGNORE INTO CARRIER (CARRIER_ID, CAR_NAME, CAR_SERVICE, CAR_PHONE, CAR_TRACK_URL, CAR_RATE) VALUES
  (1, 'Vela Express', 'Next-Day Air', '+92-800-83521', 'https://track.velashop.example/express/{tracking}', 14.99),
  (2, 'TCS Courier', 'Standard Ground', '+92-21-111-123-456', 'https://track.tcsexpress.example/?id={tracking}', 6.50),
  (3, 'DHL Global', 'International Priority', '+1-800-225-5345', 'https://www.dhl.com/en/express/tracking.html?AWB={tracking}', 24.00);

INSERT IGNORE INTO COUPON (COUPON_CODE, COUPON_DESC, COUPON_TYPE, COUPON_VALUE, COUPON_MIN_ORDER, COUPON_MAX_USES, COUPON_USED_COUNT, COUPON_EXPIRES_AT, COUPON_ACTIVE) VALUES
  ('WELCOME10', '10% off your first order over $50', 'percent', 10.00, 50.00, 500, 12, '2028-12-31 23:59:59', 1),
  ('SAVE25', '$25 off orders over $150', 'fixed', 25.00, 150.00, 200, 7, '2028-12-31 23:59:59', 1),
  ('FREESHIP', 'Flat $15 discount toward shipping', 'fixed', 15.00, 75.00, 300, 4, '2028-12-31 23:59:59', 1);
