<?php
declare(strict_types=1);

function initializeDatabase(PDO $pdo): void
{
    $pdo->exec(<<<'SQL'
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            brand TEXT NOT NULL DEFAULT 'MarketHub',
            seller TEXT NOT NULL DEFAULT 'MarketHub Official',
            category TEXT NOT NULL DEFAULT 'Electronics',
            price INTEGER NOT NULL,
            old_price INTEGER NOT NULL,
            image TEXT NOT NULL,
            rating REAL NOT NULL DEFAULT 4.5,
            review_count INTEGER NOT NULL DEFAULT 0,
            stock INTEGER NOT NULL DEFAULT 10,
            tag TEXT NOT NULL DEFAULT '',
            free_delivery INTEGER NOT NULL DEFAULT 1,
            variants_json TEXT NOT NULL DEFAULT '["Standard"]',
            description TEXT NOT NULL DEFAULT '',
            highlights_json TEXT NOT NULL DEFAULT '[]',
            approved INTEGER NOT NULL DEFAULT 1,
            deleted INTEGER NOT NULL DEFAULT 0,
            is_custom INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sellers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT 'General',
            rating REAL NOT NULL DEFAULT 4.5,
            status TEXT NOT NULL DEFAULT 'PENDING',
            joined_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            transaction_id TEXT NOT NULL,
            status TEXT NOT NULL,
            method TEXT NOT NULL,
            payment_label TEXT NOT NULL,
            failure_reason TEXT,
            refund_id TEXT,
            refunded_at TEXT,
            subtotal INTEGER NOT NULL,
            shipping INTEGER NOT NULL,
            discount INTEGER NOT NULL DEFAULT 0,
            coupon_code TEXT,
            total INTEGER NOT NULL,
            items_json TEXT NOT NULL,
            delivery_json TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reviews (
            id TEXT PRIMARY KEY,
            product_id TEXT NOT NULL,
            author TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
            id TEXT PRIMARY KEY,
            action TEXT NOT NULL,
            detail TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
    SQL);

    // Seed wallet balance and default commission rate
    $settingStmt = $pdo->prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (:key, :value)');
    $settingStmt->execute([':key' => 'wallet_balance', ':value' => '25000']);
    $settingStmt->execute([':key' => 'commission_rate', ':value' => '10']);

    // Seed initial sellers once
    $sellerCount = (int) $pdo->query('SELECT COUNT(*) FROM sellers')->fetchColumn();
    if ($sellerCount === 0) {
        $sellers = [
            ['sel_1', 'TechZone India', 'ops@techzone.example', 'Electronics', 4.8, 'APPROVED', '2026-08-12'],
            ['sel_2', 'GadgetHub Official', 'hello@gadgethub.example', 'Electronics', 4.6, 'APPROVED', '2026-09-03'],
            ['sel_3', 'FitWear Store', 'support@fitwear.example', 'Fashion & Sports', 4.5, 'APPROVED', '2026-09-21'],
            ['sel_4', 'AuraHome Direct', 'care@aurahome.example', 'Home', 4.4, 'APPROVED', '2026-10-05'],
            ['sel_5', 'PureCare Essentials', 'team@purecare.example', 'Beauty', 4.6, 'PENDING', '2026-12-18'],
            ['sel_6', 'SpiceTrail Organics', 'sales@spicetrail.example', 'Groceries', 4.3, 'PENDING', '2026-12-22'],
        ];

        $insertSeller = $pdo->prepare(
            'INSERT INTO sellers (id, name, email, category, rating, status, joined_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($sellers as $seller) {
            $insertSeller->execute($seller);
        }
    }

    // Seed featured base products once
    $productCount = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    if ($productCount === 0) {
        $now = gmdate('c');
        $baseProducts = [
            ['1', 'Wireless Headphones', 'AudioMax', 'TechZone India', 'Electronics', 2499, 3999, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600', 4.8, 1248, 18, 'Best Seller', 1, ['Matte Black', 'Silver Mist', 'Ocean Blue'], 'Over-ear Bluetooth 5.3 wireless headphones with active noise cancellation, 40-hour battery life, and fast USB-C charging.', ['40-hour battery backup', 'Active Noise Cancellation', 'Soft memory-foam ear cushions', '1-year warranty']],
            ['2', 'Smart Watch', 'PulseTech', 'GadgetHub Official', 'Electronics', 1899, 2999, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600', 4.6, 842, 9, 'Trending', 1, ['Midnight Black', 'Rose Gold', 'Slate Grey'], 'AMOLED fitness smartwatch with heart-rate tracking, SpO2 monitoring, Bluetooth calling, and IP68 water resistance.', ['1.43-inch AMOLED display', '100+ sports modes', '7-day battery life', 'IP68 water resistant']],
            ['3', 'Running Shoes', 'StridePro', 'FitWear Store', 'Fashion', 1599, 2499, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600', 4.4, 615, 4, 'Deal of the Day', 1, ['UK 7', 'UK 8', 'UK 9', 'UK 10'], 'Lightweight breathable mesh running shoes with responsive EVA foam cushioning for daily jogging and gym sessions.', ['Breathable knit upper', 'EVA cushioning midsole', 'High-grip rubber outsole', '10-day easy exchange']],
            ['4', 'Travel Backpack', 'NomadGear', 'UrbanCarry Co.', 'Fashion', 999, 1499, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600', 4.4, 493, 22, 'Value Pick', 1, ['Charcoal', 'Navy', 'Olive'], 'Water-resistant 32L laptop and travel backpack with padded 16-inch sleeve and ergonomic straps.', ['Fits up to 16-inch laptop', 'Water-resistant fabric', 'Hidden anti-theft pocket', 'Lightweight 680g']],
            ['5', 'Coffee Maker', 'BrewCraft', 'AuraHome Direct', 'Home', 3299, 4499, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600', 4.3, 318, 6, 'Top Rated', 1, ['Obsidian', 'Stainless Steel'], 'Programmable 6-cup drip coffee maker with reusable mesh filter, keep-warm plate, and auto shut-off safety.', ['6 cups in 7 minutes', 'Reusable filter basket', 'Anti-drip valve', 'Glass carafe']],
            ['6', 'Desk Lamp', 'LumaNest', 'AuraHome Direct', 'Home', 799, 1199, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600', 4.3, 274, 31, 'Budget Buy', 0, ['Warm White', 'Matte Black'], 'Eye-care LED study desk lamp with 3 color modes, stepless touch dimming, and flexible gooseneck arm.', ['3 color temperatures', 'Flicker-free LEDs', 'Touch dimming', '8W power consumption']],
            ['7', 'Gaming Controller', 'NexPlay', 'TechZone India', 'Electronics', 2199, 2999, 'https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600', 4.8, 956, 3, 'Hot Deal', 1, ['Cosmic White', 'Stealth Black'], 'Wireless dual-vibration gamepad compatible with PC, Android, and consoles with Hall-effect analog triggers.', ['2.4GHz + Bluetooth', 'Hall-effect triggers', 'Dual haptic motors', '18-hour battery']],
            ['8', 'Skincare Set', 'GlowLab', 'PureCare Essentials', 'Beauty', 1299, 1799, 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600', 4.5, 530, 15, 'Best Seller', 1, ['Normal Skin', 'Dry Skin', 'Oily Skin'], '4-step daily skincare kit featuring gentle cleanser, Vitamin C serum, hyaluronic moisturizer, and SPF 50 sunscreen.', ['Dermatologically tested', 'Paraben & sulfate free', 'Daily AM/PM routine', 'Cruelty-free']],
        ];

        $insertProduct = $pdo->prepare(
            'INSERT INTO products
             (id, name, brand, seller, category, price, old_price, image, rating, review_count, stock, tag, free_delivery, variants_json, description, highlights_json, approved, deleted, is_custom, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 0, ?)'
        );

        foreach ($baseProducts as $p) {
            $insertProduct->execute([
                $p[0],
                $p[1],
                $p[2],
                $p[3],
                $p[4],
                $p[5],
                $p[6],
                $p[7],
                $p[8],
                $p[9],
                $p[10],
                $p[11],
                $p[12],
                json_encode($p[13]),
                $p[14],
                json_encode($p[15]),
                $now,
            ]);
        }
    }
}
