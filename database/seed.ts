import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const fallback = path.resolve(process.cwd(), ".env");
  const file = fs.existsSync(envPath) ? envPath : fs.existsSync(fallback) ? fallback : null;
  if (!file) return;
  const content = fs.readFileSync(file, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

async function main() {
  loadEnvFile();
  const uri = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL;
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || "vela_ecommerce";
  const conn = uri
    ? await mysql.createConnection(uri)
    : await mysql.createConnection({
        host: process.env.DB_HOST || process.env.MYSQLHOST || "127.0.0.1",allowPublicKeyRetrieval: true,
        port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
        user: process.env.DB_USER || process.env.MYSQLUSER || "root",
        password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
        database: dbName,
      });

  try {
    console.log("Seeding Vela E-Commerce database...");

    // 1. Categories
    const categories = [
      [1, "Audio & Sound", "Studio-grade headphones, wireless speakers, and desk acoustics.", "audio-sound", 1],
      [2, "Workspace & Desk", "Minimalist mechanical keyboards, lighting, and ergonomic accessories.", "workspace-desk", 1],
      [3, "Home & Living", "Architectural ceramicware, smart lamps, and tactile everyday goods.", "home-living", 1],
      [4, "Carry & Travel", "Weatherproof backpacks, leather organizers, and modular travel kits.", "carry-travel", 1],
      [5, "Timepieces", "Precision automatic and sapphire-crystal minimalist watches.", "timepieces", 1],
      [6, "Smart Tech", "Compact power stations, GaN chargers, and ambient home sensors.", "smart-tech", 1],
    ];
    for (const c of categories) {
      await conn.query(
        `INSERT INTO CATEGORY (CATEGORY_ID, CAT_NAME, CAT_DESC, CAT_SLUG, CAT_ACTIVE)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE CAT_NAME = VALUES(CAT_NAME), CAT_DESC = VALUES(CAT_DESC), CAT_ACTIVE = VALUES(CAT_ACTIVE)`,
        c
      );
    }

    // 2. Warehouses
    const warehouses = [
      [1, "Central Fulfillment Hub", "Karachi", "+92-21-555-0140", 25000, "Tariq Mahmood"],
      [2, "Northern Distribution Center", "Lahore", "+92-42-555-0188", 18000, "Nadia Qureshi"],
      [3, "Capital Express Depot", "Islamabad", "+92-51-555-0192", 9500, "Bilal Ahmed"],
    ];
    for (const w of warehouses) {
      await conn.query(
        `INSERT INTO WAREHOUSE (WAREHOUSE_ID, WH_NAME, WH_CITY, WH_PHONE, WH_CAPACITY, WH_MANAGER)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE WH_NAME = VALUES(WH_NAME), WH_CITY = VALUES(WH_CITY), WH_MANAGER = VALUES(WH_MANAGER)`,
        w
      );
    }

    // 3. Suppliers
    const suppliers = [
      [1, "Nordic Acoustic Labs", "Henrik Lind", "orders@nordicacoustic.example", "+46-8-555-0112", "Sweden"],
      [2, "Kyoto Craft Foundry", "Kenji Sato", "supply@kyotocraft.example", "+81-75-555-0144", "Japan"],
      [3, "Meridian Electronics", "Elena Rostova", "b2b@meridianelec.example", "+49-30-555-0167", "Germany"],
      [4, "Atlas Textile Co.", "Omar Farooq", "trade@atlastextile.example", "+92-21-555-0231", "Pakistan"],
    ];
    for (const s of suppliers) {
      await conn.query(
        `INSERT INTO SUPPLIER (SUPPLIER_ID, SUP_NAME, SUP_CONTACT, SUP_EMAIL, SUP_PHONE, SUP_COUNTRY)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE SUP_NAME = VALUES(SUP_NAME), SUP_CONTACT = VALUES(SUP_CONTACT)`,
        s
      );
    }

    // 4. Carriers
    const carriers = [
      [1, "Vela Express", "Next-Day Air", "+92-800-83521", "https://track.velashop.example/express/{tracking}", 14.99],
      [2, "TCS Courier", "Standard Ground", "+92-21-111-123-456", "https://track.tcsexpress.example/?id={tracking}", 6.50],
      [3, "DHL Global", "International Priority", "+1-800-225-5345", "https://www.dhl.com/en/express/tracking.html?AWB={tracking}", 24.00],
    ];
    for (const car of carriers) {
      await conn.query(
        `INSERT INTO CARRIER (CARRIER_ID, CAR_NAME, CAR_SERVICE, CAR_PHONE, CAR_TRACK_URL, CAR_RATE)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE CAR_NAME = VALUES(CAR_NAME), CAR_RATE = VALUES(CAR_RATE)`,
        car
      );
    }

    // 5. Products (12 rich catalog items)
    const products = [
      [1, "Sonora ANC Studio Headphones", "AUD-SNR-001", "Adaptive active noise cancellation with 40-hour battery life, custom 40mm titanium drivers, and memory-foam lambskin earcups engineered for effortless studio fidelity.", "/images/prod-headphones.svg", 249.00, "active", 1, 1],
      [2, "Monolith Wireless Bookshelf Speaker", "AUD-MNL-002", "Warm room-filling acoustic projection housed in matte walnut and anodized aluminum. Supports AirPlay 2, Bluetooth 5.3, and optical input.", "/images/prod-speaker.svg", 329.00, "active", 1, 1],
      [3, "Kanso 75% Mechanical Keyboard", "WRK-KNS-003", "Gasket-mounted CNC aluminum chassis with hot-swappable tactile switches, PBT dye-sub keycaps, and tri-mode wireless connectivity.", "/images/prod-keyboard.svg", 168.00, "active", 1, 2],
      [4, "Solis Linear Desk Lamp", "WRK-SLS-004", "Flicker-free CRI 97+ architectural LED desk lighting with stepless dimming, color temperature tuning, and weighted steel base.", "/images/prod-lamp.svg", 119.00, "active", 1, 2],
      [5, "Walnut Monitor Riser Shelf", "WRK-WMR-005", "Hand-finished American walnut desktop platform with integrated cable pass-through and matte steel legs for ergonomic posture.", "/images/prod-shelf.svg", 94.00, "active", 0, 2],
      [6, "Hearth Stoneware Pour-Over Set", "HOM-HRS-006", "Kiln-fired matte ceramic dripper and insulated carafe crafted in small batches for balanced morning extraction.", "/images/prod-ceramic.svg", 68.00, "active", 1, 3],
      [7, "Nimbus Diffuser & Ambient Light", "HOM-NMB-007", "Ultrasonic cool-mist diffuser wrapped in fluted porcelain glass with a gentle warm candle-mode halo.", "/images/prod-diffuser.svg", 79.00, "active", 0, 3],
      [8, "Nomad 24L Weatherproof Pack", "CRY-NMD-008", "Recycled ballistic nylon commuter backpack with suspended 16-inch laptop sleeve, magnetic chest strap, and quick-access top pocket.", "/images/prod-backpack.svg", 145.00, "active", 1, 4],
      [9, "Atelier Full-Grain Tech Folio", "CRY-ATF-009", "Vegetable-tanned leather organizer that holds chargers, pens, passports, and SSDs neatly flat inside any carry-on.", "/images/prod-folio.svg", 64.00, "active", 0, 4],
      [10, "Meridian Automatic Field Watch", "TMP-MRD-010", "39mm brushed 316L steel case, Japanese automatic movement with 42-hour reserve, domed sapphire crystal, and 100m water resistance.", "/images/prod-watch.svg", 289.00, "active", 1, 5],
      [11, "Pulse 140W GaN Travel Charger", "SMT-PLS-011", "Ultra-compact three-port USB-C wall adapter capable of fast-charging two laptops and a phone simultaneously with active thermal control.", "/images/prod-charger.svg", 82.00, "active", 0, 6],
      [12, "Aura Air Quality & Climate Sensor", "SMT-AUR-012", "E-ink desktop monitor tracking CO2, PM2.5, humidity, and temperature with 9-month USB-C battery endurance.", "/images/prod-sensor.svg", 98.00, "active", 0, 6],
    ];
    for (const p of products) {
      await conn.query(
        `INSERT INTO PRODUCT (PRODUCT_ID, PROD_NAME, PROD_SKU, PROD_DESC, PROD_IMAGE_URL, PROD_PRICE, PROD_STATUS, PROD_FEATURED, CATEGORY_ID)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE PROD_NAME = VALUES(PROD_NAME), PROD_PRICE = VALUES(PROD_PRICE), PROD_IMAGE_URL = VALUES(PROD_IMAGE_URL), PROD_FEATURED = VALUES(PROD_FEATURED)`,
        p
      );
    }

    // 6. Inventory (includes deliberate low-stock items for dashboard alerts!)
    const inventory: [number, number, number, number, string][] = [
      [1, 1, 42, 12, "A-01-01"],
      [2, 1, 18, 8, "N-02-04"],
      [1, 2, 7, 10, "A-01-03"], // low stock
      [2, 2, 9, 6, "N-02-02"],
      [1, 3, 28, 10, "B-03-01"],
      [3, 3, 6, 8, "C-01-02"],  // low stock
      [1, 4, 34, 10, "B-04-02"],
      [1, 5, 5, 10, "B-05-01"], // low stock
      [2, 5, 12, 6, "N-03-01"],
      [1, 6, 56, 15, "C-02-01"],
      [2, 7, 24, 10, "N-04-03"],
      [1, 8, 31, 10, "D-01-02"],
      [3, 8, 11, 5, "C-02-04"],
      [1, 9, 45, 12, "D-02-01"],
      [1, 10, 4, 8, "E-01-01"], // low stock
      [2, 10, 14, 5, "N-05-01"],
      [1, 11, 60, 15, "F-01-01"],
      [3, 12, 8, 10, "F-02-03"], // low stock
    ];
    for (const inv of inventory) {
      await conn.query(
        `INSERT INTO INVENTORY (WAREHOUSE_ID, PRODUCT_ID, INV_QTY, INV_REORDER_LVL, INV_BIN, INV_LAST_COUNT)
         VALUES (?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE INV_QTY = VALUES(INV_QTY), INV_REORDER_LVL = VALUES(INV_REORDER_LVL), INV_BIN = VALUES(INV_BIN)`,
        inv
      );
    }

    // 7. Product-Supplier links
    const psLinks: [number, number, number, number, number, number][] = [
      [1, 1, 118.00, 14, 20, 1],
      [1, 3, 126.50, 10, 10, 0],
      [2, 1, 165.00, 18, 10, 1],
      [3, 3, 74.00, 12, 25, 1],
      [4, 2, 52.00, 16, 20, 1],
      [5, 2, 41.00, 14, 15, 1],
      [6, 2, 28.00, 10, 30, 1],
      [7, 2, 33.50, 12, 20, 1],
      [8, 4, 58.00, 7, 40, 1],
      [9, 4, 24.50, 7, 50, 1],
      [10, 3, 139.00, 21, 10, 1],
      [11, 3, 34.00, 9, 50, 1],
      [12, 1, 46.00, 14, 20, 1],
    ];
    for (const ps of psLinks) {
      await conn.query(
        `INSERT INTO PRODUCT_SUPPLIER (PRODUCT_ID, SUPPLIER_ID, PS_COST, PS_LEAD_DAYS, PS_MIN_ORDER, PS_PREFERRED)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE PS_COST = VALUES(PS_COST), PS_PREFERRED = VALUES(PS_PREFERRED)`,
        ps
      );
    }

    // 8. Coupons
    const coupons = [
      ["WELCOME10", "10% off your first order over $50", "percent", 10.00, 50.00, 500, 12, "2028-12-31 23:59:59", 1],
      ["SAVE25", "$25 off orders over $150", "fixed", 25.00, 150.00, 200, 7, "2028-12-31 23:59:59", 1],
      ["FREESHIP", "Flat $15 discount toward shipping", "fixed", 15.00, 75.00, 300, 4, "2028-12-31 23:59:59", 1],
    ];
    for (const c of coupons) {
      await conn.query(
        `INSERT INTO COUPON (COUPON_CODE, COUPON_DESC, COUPON_TYPE, COUPON_VALUE, COUPON_MIN_ORDER, COUPON_MAX_USES, COUPON_USED_COUNT, COUPON_EXPIRES_AT, COUPON_ACTIVE)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE COUPON_ACTIVE = VALUES(COUPON_ACTIVE)`,
        c
      );
    }

    // 9. Customers & Admin (real bcrypt hashes!)
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@123456!";
    const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || "Customer@12345!";
    const adminHash = await bcrypt.hash(adminPassword, 12);
    const custHash = await bcrypt.hash(customerPassword, 12);

    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@velashop.com";
    const saraEmail = process.env.SEED_CUSTOMER_EMAIL || "sara.khan@example.com";

    const customers: [number, string, string, string, string, string, "admin" | "customer", number][] = [
      [1, "Talal", "Admin", adminEmail, "+92-300-5550101", adminHash, "admin", 1],
      [2, "Sara", "Khan", saraEmail, "+92-301-5550114", custHash, "customer", 1],
      [3, "Hamza", "Siddiqui", "hamza.s@example.com", "+92-321-5550189", custHash, "customer", 1],
      [4, "Ayesha", "Malik", "ayesha.m@example.com", "+92-333-5550147", custHash, "customer", 1],
    ];
    for (const u of customers) {
      await conn.query(
        `INSERT INTO CUSTOMER (CUSTOMER_ID, CUST_FNAME, CUST_LNAME, CUST_EMAIL, CUST_PHONE, CUST_PASSWORD_HASH, CUST_ROLE, CUST_IS_ACTIVE)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE CUST_FNAME = VALUES(CUST_FNAME), CUST_LNAME = VALUES(CUST_LNAME), CUST_ROLE = VALUES(CUST_ROLE)`,
        u
      );
    }

    // 10. Addresses
    const addresses = [
      [1, "House 14-B, Street 7, Clifton Block 4", "Karachi", "Sindh", "75600", "both", 2],
      [2, "Suite 402, Arfa Tower, Ferozepur Road", "Lahore", "Punjab", "54600", "shipping", 2],
      [3, "Flat 9, Gulberg Green Residency", "Islamabad", "ICT", "44000", "both", 3],
      [4, "28-C DHA Phase 6, Main Boulevard", "Lahore", "Punjab", "54792", "both", 4],
    ];
    for (const a of addresses) {
      await conn.query(
        `INSERT INTO ADDRESS (ADDRESS_ID, ADDR_LINE1, ADDR_CITY, ADDR_STATE, ADDR_POSTAL, ADDR_TYPE, CUSTOMER_ID)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE ADDR_LINE1 = VALUES(ADDR_LINE1)`,
        a
      );
    }

    // 11. Historical Orders, Order Items, Payments & Shipments (for realistic analytics!)
    const orders = [
      [1, -52, "delivered", 24.90, 14.99, 313.09, "Leave with front desk.", "WELCOME10", 2, 1],
      [2, -38, "delivered", 0.00, 6.50, 335.50, null, null, 3, 3],
      [3, -24, "delivered", 25.00, 14.99, 278.99, "Gift wrap requested.", "SAVE25", 4, 4],
      [4, -12, "shipped", 0.00, 6.50, 219.50, null, null, 2, 2],
      [5, -4, "processing", 0.00, 14.99, 303.99, "Call on arrival.", null, 3, 3],
      [6, -1, "pending", 0.00, 6.50, 174.50, null, null, 4, 4],
    ] as const;

    for (const [id, dayOffset, status, discount, shipping, total, notes, coupon, custId, addrId] of orders) {
      await conn.query(
        `INSERT IGNORE INTO ORDERS (ORDER_ID, ORD_DATE, ORD_STATUS, ORD_DISCOUNT, ORD_SHIPPING, ORD_TOTAL, ORD_NOTES, ORD_COUPON, CUSTOMER_ID, ADDRESS_ID)
         VALUES (?, DATE_ADD(NOW(), INTERVAL ? DAY), ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, dayOffset, status, discount, shipping, total, notes, coupon, custId, addrId]
      );
    }

    const orderItems: [number, number, number, number, number, number][] = [
      [1, 1, 1, 249.00, 24.90, 224.10],
      [1, 6, 1, 68.00, 0.00, 68.00],
      [2, 2, 1, 329.00, 0.00, 329.00],
      [3, 10, 1, 289.00, 25.00, 264.00],
      [4, 4, 1, 119.00, 0.00, 119.00],
      [4, 5, 1, 94.00, 0.00, 94.00],
      [5, 10, 1, 289.00, 0.00, 289.00],
      [6, 3, 1, 168.00, 0.00, 168.00],
    ];
    for (const oi of orderItems) {
      await conn.query(
        `INSERT IGNORE INTO ORDER_ITEM (ORDER_ID, PRODUCT_ID, OI_QTY, OI_UNIT_PRICE, OI_DISCOUNT, OI_LINE_TOTAL)
         VALUES (?, ?, ?, ?, ?, ?)`,
        oi
      );
    }

    const payments: [number, string, number, number, string, string][] = [
      [1, "cod", 313.09, -50, "paid", "COD-VERIFIED-1001"],
      [2, "card", 335.50, -38, "paid", "GATEWAY-TXN-2002"],
      [3, "card", 278.99, -24, "paid", "GATEWAY-TXN-3003"],
      [4, "bank_transfer", 219.50, -12, "paid", "BANK-REF-4004"],
      [5, "cod", 303.99, -4, "pending", "COD-PENDING-5005"],
      [6, "cod", 174.50, -1, "pending", "COD-PENDING-6006"],
    ];
    for (const [orderId, method, amount, dayOffset, status, ref] of payments) {
      await conn.query(
        `INSERT IGNORE INTO PAYMENT (ORDER_ID, PAY_METHOD, PAY_AMOUNT, PAY_DATE, PAY_STATUS, PAY_REF)
         VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY), ?, ?)`,
        [orderId, method, amount, dayOffset, status, ref]
      );
    }

    const shipments: [number, number, string, string, number | null, number, number, number][] = [
      [1, -51, "VELA-2026-001001", "delivered", -49, -49, 1, 1],
      [2, -37, "TCS-2026-002002", "delivered", -33, -34, 2, 2],
      [3, -23, "VELA-2026-003003", "delivered", -21, -21, 3, 1],
      [4, -10, "TCS-2026-004004", "in_transit", null, 2, 4, 2],
      [5, -3, "VELA-2026-005005", "packed", null, 1, 5, 1],
    ];
    for (const [id, shipOffset, tracking, status, deliveredOffset, estOffset, orderId, carrierId] of shipments) {
      await conn.query(
        `INSERT IGNORE INTO SHIPMENT (SHIP_ID, SHIP_DATE, SHIP_TRACKING, SHIP_STATUS, SHIP_DELIVERED, SHIP_ESTIMATED, ORDER_ID, CARRIER_ID)
         VALUES (?, DATE_ADD(NOW(), INTERVAL ? DAY), ?, ?, ${deliveredOffset !== null ? "DATE_ADD(NOW(), INTERVAL ? DAY)" : "NULL"}, DATE_ADD(NOW(), INTERVAL ? DAY), ?, ?)`,
        deliveredOffset !== null
          ? [id, shipOffset, tracking, status, deliveredOffset, estOffset, orderId, carrierId]
          : [id, shipOffset, tracking, status, estOffset, orderId, carrierId]
      );
    }

    // 12. Reviews
    const reviews = [
      [1, 5, "Remarkable clarity and comfort", "I wear the Sonora headphones for 7+ hours a day while coding. Zero ear fatigue and the ANC softens office chatter completely.", "approved", 2, 1],
      [2, 5, "Built like a musical instrument", "The walnut finish on the Monolith speaker fits right into our living room. Rich low-end without feeling boomy.", "approved", 3, 2],
      [3, 4, "Crisp tactile feel", "Kanso 75% feels solid and sounds thocky out of the box. Would love a subtle carry sleeve included.", "approved", 4, 3],
      [4, 5, "My new daily timepiece", "Sapphire crystal catches the light cleanly and the automatic sweep is dead smooth. Worth every dollar.", "approved", 4, 10],
      [5, 5, "Elevated my morning coffee ritual", "The stoneware retains heat remarkably well and pours evenly.", "approved", 2, 6],
      [6, 4, "Great commuter bag", "Fits my 16-inch laptop and camera cube comfortably even in heavy rain.", "pending", 3, 8],
    ];
    for (const r of reviews) {
      await conn.query(
        `INSERT IGNORE INTO REVIEW (REVIEW_ID, REV_RATING, REV_TITLE, REV_BODY, REV_STATUS, CUSTOMER_ID, PRODUCT_ID)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        r
      );
    }

    // 13. Wishlist sample
    await conn.query(`INSERT IGNORE INTO WISHLIST_ITEM (CUSTOMER_ID, PRODUCT_ID) VALUES (2, 10), (2, 8)`);

    // 14. Active cart sample
    await conn.query(
      `INSERT IGNORE INTO CART (CART_ID, CART_STATUS, CART_COUPON, CUSTOMER_ID) VALUES (1, 'active', NULL, 2)`
    );
    await conn.query(
      `INSERT IGNORE INTO CART_ITEM (CART_ID, PRODUCT_ID, CI_QTY, CI_UNIT_PRICE, CI_NOTES) VALUES (1, 11, 1, 82.00, NULL)`
    );

    console.log("Seed complete!");
    console.log(`  Admin Login:    ${adminEmail} / ${adminPassword}`);
    console.log(`  Customer Login: ${saraEmail} / ${customerPassword}`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
