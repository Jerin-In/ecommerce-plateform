<?php
declare(strict_types=1);

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/config/helpers.php';
require_once __DIR__ . '/database/init.php';

// CORS headers for local Vite development
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
];
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $pdo = getDatabaseConnection();
    initializeDatabase($pdo);
} catch (Throwable $e) {
    sendJson(['error' => 'Database initialization failed', 'message' => $e->getMessage()], 500);
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rtrim($uriPath, '/');
if ($path === '') {
    $path = '/';
}

// Helper to get setting
function getSetting(PDO $pdo, string $key, string $default): string
{
    $stmt = $pdo->prepare('SELECT value FROM settings WHERE key = :key');
    $stmt->execute([':key' => $key]);
    $val = $stmt->fetchColumn();
    return $val === false ? $default : (string) $val;
}

function setSetting(PDO $pdo, string $key, string $value): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO settings (key, value) VALUES (:key, :value)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    $stmt->execute([':key' => $key, ':value' => $value]);
}

// 1. Health check
if ($path === '/api/health' && $method === 'GET') {
    sendJson([
        'ok' => true,
        'service' => 'MarketHub PHP API',
        'phpVersion' => PHP_VERSION,
        'database' => strtolower((string) (getenv('DB_DRIVER') ?: 'sqlite')),
        'time' => gmdate('c'),
    ]);
}

// 2. Coupons
if ($path === '/api/coupons' && $method === 'GET') {
    sendJson(['coupons' => getCouponsList()]);
}

if ($path === '/api/coupons/validate' && $method === 'POST') {
    $body = getJsonBody();
    $code = isset($body['code']) ? (string) $body['code'] : '';
    $subtotal = max(0, (int) ($body['subtotal'] ?? 0));
    sendJson(evaluateCouponCode($code, $subtotal));
}

// 3. Wallet
if ($path === '/api/wallet' && $method === 'GET') {
    sendJson(['balance' => (int) getSetting($pdo, 'wallet_balance', '25000')]);
}

if ($path === '/api/wallet/topup' && $method === 'POST') {
    $body = getJsonBody();
    $amount = max(1, min(100000, (int) ($body['amount'] ?? 10000)));
    $current = (int) getSetting($pdo, 'wallet_balance', '25000');
    $next = $current + $amount;
    setSetting($pdo, 'wallet_balance', (string) $next);
    sendJson(['balance' => $next, 'added' => $amount]);
}

if ($path === '/api/wallet/reset' && $method === 'POST') {
    setSetting($pdo, 'wallet_balance', '25000');
    sendJson(['balance' => 25000]);
}

// 4. Products CRUD
if ($path === '/api/products' && $method === 'GET') {
    $includeHidden = ($_GET['includeHidden'] ?? '0') === '1';
    $sql = $includeHidden
        ? 'SELECT * FROM products WHERE deleted = 0 ORDER BY is_custom DESC, created_at DESC'
        : 'SELECT * FROM products WHERE deleted = 0 AND approved = 1 ORDER BY is_custom DESC, created_at DESC';

    $rows = $pdo->query($sql)->fetchAll();
    sendJson(['products' => array_map('formatProductRow', $rows)]);
}

if ($path === '/api/products' && $method === 'POST') {
    $body = getJsonBody();
    $name = trim((string) ($body['name'] ?? ''));
    $price = max(1, (int) ($body['price'] ?? 0));

    if ($name === '' || $price <= 0) {
        sendJson(['error' => 'Product name and valid price are required.'], 422);
    }

    $id = generateId('adm');
    $oldPrice = max($price, (int) ($body['oldPrice'] ?? $price));
    $variants = $body['variants'] ?? ['Standard'];
    if (is_string($variants)) {
        $variants = array_values(array_filter(array_map('trim', explode(',', $variants))));
    }
    if (!is_array($variants) || count($variants) === 0) {
        $variants = ['Standard'];
    }

    $seller = trim((string) ($body['seller'] ?? 'MarketHub Official')) ?: 'MarketHub Official';
    $highlights = [
        'Saved via MarketHub PHP Backend API',
        "Sold by {$seller}",
        '7-day easy replacement policy',
    ];

    $stmt = $pdo->prepare(
        'INSERT INTO products
         (id, name, brand, seller, category, price, old_price, image, rating, review_count, stock, tag, free_delivery, variants_json, description, highlights_json, approved, deleted, is_custom, created_at)
         VALUES (:id, :name, :brand, :seller, :category, :price, :old_price, :image, 4.5, 0, :stock, :tag, :free_delivery, :variants_json, :description, :highlights_json, 1, 0, 1, :created_at)'
    );

    $stmt->execute([
        ':id' => $id,
        ':name' => $name,
        ':brand' => trim((string) ($body['brand'] ?? 'MarketHub')) ?: 'MarketHub',
        ':seller' => $seller,
        ':category' => trim((string) ($body['category'] ?? 'Electronics')) ?: 'Electronics',
        ':price' => $price,
        ':old_price' => $oldPrice,
        ':image' => trim((string) ($body['image'] ?? '')) ?: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
        ':stock' => max(0, (int) ($body['stock'] ?? 10)),
        ':tag' => trim((string) ($body['tag'] ?? 'New Arrival')),
        ':free_delivery' => !empty($body['freeDelivery']) ? 1 : 0,
        ':variants_json' => json_encode($variants),
        ':description' => trim((string) ($body['description'] ?? '')) ?: "{$name} added from MarketHub Admin Console.",
        ':highlights_json' => json_encode($highlights),
        ':created_at' => gmdate('c'),
    ]);

    addAuditLog($pdo, 'PRODUCT_ADDED', "Added \"{$name}\" (₹{$price})");
    $rowStmt = $pdo->prepare('SELECT * FROM products WHERE id = :id');
    $rowStmt->execute([':id' => $id]);
    sendJson(['product' => formatProductRow($rowStmt->fetch())], 201);
}

if (preg_match('#^/api/products/([^/]+)$#', $path, $m)) {
    $productId = urldecode($m[1]);

    if ($method === 'PATCH') {
        $body = getJsonBody();
        $fields = [];
        $params = [':id' => $productId];

        if (array_key_exists('stock', $body)) {
            $fields[] = 'stock = :stock';
            $params[':stock'] = max(0, (int) $body['stock']);
        }
        if (array_key_exists('price', $body)) {
            $fields[] = 'price = :price';
            $params[':price'] = max(1, (int) $body['price']);
        }
        if (array_key_exists('oldPrice', $body)) {
            $fields[] = 'old_price = :old_price';
            $params[':old_price'] = max(1, (int) $body['oldPrice']);
        }
        if (array_key_exists('approved', $body)) {
            $fields[] = 'approved = :approved';
            $params[':approved'] = $body['approved'] ? 1 : 0;
        }
        if (array_key_exists('deleted', $body)) {
            $fields[] = 'deleted = :deleted';
            $params[':deleted'] = $body['deleted'] ? 1 : 0;
        }

        if (count($fields) > 0) {
            $existsStmt = $pdo->prepare('SELECT id FROM products WHERE id = :id');
            $existsStmt->execute([':id' => $productId]);
            if ($existsStmt->fetchColumn() !== false) {
                $sql = 'UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = :id';
                $pdo->prepare($sql)->execute($params);
            } else {
                // Upsert minimal override for generated infinite-catalog product IDs
                $insert = $pdo->prepare(
                    'INSERT INTO products
                     (id, name, brand, seller, category, price, old_price, image, stock, approved, deleted, is_custom, created_at)
                     VALUES (:id, :name, :brand, :seller, :category, :price, :old_price, :image, :stock, :approved, :deleted, 0, :created_at)'
                );
                $insert->execute([
                    ':id' => $productId,
                    ':name' => (string) ($body['name'] ?? "Product #{$productId}"),
                    ':brand' => (string) ($body['brand'] ?? 'MarketHub'),
                    ':seller' => (string) ($body['seller'] ?? 'MarketHub'),
                    ':category' => (string) ($body['category'] ?? 'General'),
                    ':price' => max(1, (int) ($body['price'] ?? 499)),
                    ':old_price' => max(1, (int) ($body['oldPrice'] ?? 699)),
                    ':image' => (string) ($body['image'] ?? ''),
                    ':stock' => max(0, (int) ($body['stock'] ?? 10)),
                    ':approved' => array_key_exists('approved', $body) ? ($body['approved'] ? 1 : 0) : 1,
                    ':deleted' => !empty($body['deleted']) ? 1 : 0,
                    ':created_at' => gmdate('c'),
                ]);
            }

            addAuditLog($pdo, 'PRODUCT_UPDATED', "Updated product #{$productId}: " . implode(', ', array_keys($body)));
        }

        sendJson(['ok' => true, 'id' => $productId]);
    }

    if ($method === 'DELETE') {
        $existsStmt = $pdo->prepare('SELECT name FROM products WHERE id = :id');
        $existsStmt->execute([':id' => $productId]);
        $name = $existsStmt->fetchColumn();

        if ($name !== false) {
            $pdo->prepare('UPDATE products SET deleted = 1 WHERE id = :id')->execute([':id' => $productId]);
            addAuditLog($pdo, 'PRODUCT_DELETED', "Removed \"{$name}\" from catalog");
        }
        sendJson(['ok' => true, 'id' => $productId]);
    }
}

// 5. Orders & server-side checkout
if ($path === '/api/orders' && $method === 'GET') {
    $rows = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC')->fetchAll();
    sendJson(['orders' => array_map('formatOrderRow', $rows)]);
}

if ($path === '/api/orders/checkout' && $method === 'POST') {
    $body = getJsonBody();
    $methodType = strtolower(trim((string) ($body['method'] ?? '')));
    $details = is_array($body['details'] ?? null) ? $body['details'] : [];
    $items = is_array($body['items'] ?? null) ? $body['items'] : [];
    $couponCode = isset($body['couponCode']) ? (string) $body['couponCode'] : null;
    $deliveryLocation = is_array($body['deliveryLocation'] ?? null) ? $body['deliveryLocation'] : null;

    if (count($items) === 0) {
        sendJson(['success' => false, 'error' => 'Cart is empty.'], 422);
    }

    // Recompute totals server-side from item snapshots
    $cleanItems = [];
    $subtotal = 0;
    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }
        $price = max(0, (int) ($item['price'] ?? 0));
        $qty = max(1, (int) ($item['quantity'] ?? 1));
        $subtotal += $price * $qty;
        $cleanItems[] = [
            'id' => $item['id'] ?? '',
            'name' => (string) ($item['name'] ?? 'Product'),
            'variant' => isset($item['variant']) ? (string) $item['variant'] : null,
            'price' => $price,
            'quantity' => $qty,
            'image' => (string) ($item['image'] ?? ''),
        ];
    }

    $couponEval = evaluateCouponCode($couponCode, $subtotal);
    $discount = $couponEval['valid'] ? (int) $couponEval['discount'] : 0;
    $appliedCoupon = $couponEval['valid'] ? $couponEval['coupon']['code'] : null;
    $shipping = ($subtotal === 0 || $subtotal >= 999 || $couponEval['freeShipping']) ? 0 : 49;
    $total = max(0, $subtotal - $discount + $shipping);

    $paymentStatus = 'PAID';
    $paymentLabel = strtoupper($methodType);
    $failureReason = null;

    $pdo->beginTransaction();
    try {
        $walletBalance = (int) getSetting($pdo, 'wallet_balance', '25000');

        if ($methodType === 'wallet') {
            if ($walletBalance < $total) {
                $failureReason = 'Insufficient Test Wallet balance (Available: ₹' . number_format($walletBalance) . ').';
            } else {
                $walletBalance -= $total;
                setSetting($pdo, 'wallet_balance', (string) $walletBalance);
                $paymentLabel = 'MarketHub Test Wallet';
            }
        } elseif ($methodType === 'upi') {
            $upiId = trim((string) ($details['upiId'] ?? ''));
            $upiErr = validateUpiId($upiId);
            if ($upiErr !== null) {
                $failureReason = $upiErr;
            } elseif (str_starts_with(strtolower($upiId), 'fail@')) {
                $failureReason = 'Simulated UPI decline: transaction rejected by test bank.';
            } else {
                $paymentLabel = "UPI • {$upiId}";
            }
        } elseif ($methodType === 'card') {
            $cardErr = validateCardDetails($details);
            $digits = preg_replace('/\D/', '', (string) ($details['number'] ?? '')) ?? '';
            if ($cardErr !== null) {
                $failureReason = $cardErr;
            } elseif (str_ends_with($digits, '0002')) {
                $failureReason = 'Simulated card decline: insufficient funds on test card.';
            } else {
                $brand = detectCardBrand($digits);
                $last4 = substr($digits, -4);
                // Store only masked brand + last4 — never full card number or CVV
                $paymentLabel = "{$brand} •••• {$last4}";
            }
        } elseif ($methodType === 'cod') {
            $paymentStatus = 'COD_PENDING';
            $paymentLabel = 'Cash on Delivery (Test)';
        } else {
            $failureReason = 'Unsupported payment method.';
        }

        if ($failureReason !== null) {
            $paymentStatus = 'FAILED';
        }

        $orderId = generateId('MH');
        $transactionId = generateId('pay_test');
        $createdAt = gmdate('c');

        $insert = $pdo->prepare(
            'INSERT INTO orders
             (id, transaction_id, status, method, payment_label, failure_reason, subtotal, shipping, discount, coupon_code, total, items_json, delivery_json, created_at)
             VALUES (:id, :txn, :status, :method, :label, :reason, :subtotal, :shipping, :discount, :coupon, :total, :items, :delivery, :created_at)'
        );
        $insert->execute([
            ':id' => $orderId,
            ':txn' => $transactionId,
            ':status' => $paymentStatus,
            ':method' => $methodType,
            ':label' => $paymentLabel,
            ':reason' => $failureReason,
            ':subtotal' => $subtotal,
            ':shipping' => $shipping,
            ':discount' => $discount,
            ':coupon' => $appliedCoupon,
            ':total' => $total,
            ':items' => json_encode($cleanItems),
            ':delivery' => $deliveryLocation !== null ? json_encode($deliveryLocation) : null,
            ':created_at' => $createdAt,
        ]);

        if ($failureReason === null) {
            addAuditLog($pdo, 'ORDER_CREATED', "Order {$orderId} ({$paymentStatus}) — ₹{$total}");
        }

        $pdo->commit();

        $rowStmt = $pdo->prepare('SELECT * FROM orders WHERE id = :id');
        $rowStmt->execute([':id' => $orderId]);
        $order = formatOrderRow($rowStmt->fetch());

        sendJson([
            'success' => $failureReason === null,
            'error' => $failureReason,
            'order' => $order,
            'walletBalance' => $walletBalance,
        ], $failureReason === null ? 201 : 400);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendJson(['success' => false, 'error' => 'Checkout failed on PHP server.', 'message' => $e->getMessage()], 500);
    }
}

if (preg_match('#^/api/orders/([^/]+)/status$#', $path, $m) && $method === 'PATCH') {
    $orderId = urldecode($m[1]);
    $body = getJsonBody();
    $allowed = ['PAID', 'COD_PENDING', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'REFUNDED', 'FAILED'];
    $nextStatus = strtoupper(trim((string) ($body['status'] ?? '')));

    if (!in_array($nextStatus, $allowed, true)) {
        sendJson(['error' => 'Invalid order status.'], 422);
    }

    $pdo->prepare('UPDATE orders SET status = :status WHERE id = :id')->execute([
        ':status' => $nextStatus,
        ':id' => $orderId,
    ]);
    addAuditLog($pdo, 'ORDER_STATUS', "Order {$orderId} changed to {$nextStatus}");

    $rowStmt = $pdo->prepare('SELECT * FROM orders WHERE id = :id');
    $rowStmt->execute([':id' => $orderId]);
    $row = $rowStmt->fetch();
    if (!$row) {
        sendJson(['error' => 'Order not found.'], 404);
    }
    sendJson(['order' => formatOrderRow($row)]);
}

if (preg_match('#^/api/orders/([^/]+)/refund$#', $path, $m) && $method === 'POST') {
    $orderId = urldecode($m[1]);
    $refundable = ['PAID', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = :id');
        $stmt->execute([':id' => $orderId]);
        $row = $stmt->fetch();

        if (!$row) {
            $pdo->rollBack();
            sendJson(['error' => 'Order not found.'], 404);
        }
        if (!in_array($row['status'], $refundable, true)) {
            $pdo->rollBack();
            sendJson(['error' => 'Order is not eligible for refund.'], 400);
        }

        $refundId = generateId('rfnd_test');
        $refundedAt = gmdate('c');
        $pdo->prepare(
            'UPDATE orders SET status = :status, refund_id = :rid, refunded_at = :rat WHERE id = :id'
        )->execute([
            ':status' => 'REFUNDED',
            ':rid' => $refundId,
            ':rat' => $refundedAt,
            ':id' => $orderId,
        ]);

        $walletBalance = (int) getSetting($pdo, 'wallet_balance', '25000');
        if ($row['method'] !== 'cod') {
            $walletBalance += (int) $row['total'];
            setSetting($pdo, 'wallet_balance', (string) $walletBalance);
        }

        addAuditLog($pdo, 'ORDER_REFUNDED', "Refunded ₹{$row['total']} for order {$orderId}");
        $pdo->commit();

        $updatedStmt = $pdo->prepare('SELECT * FROM orders WHERE id = :id');
        $updatedStmt->execute([':id' => $orderId]);
        sendJson([
            'order' => formatOrderRow($updatedStmt->fetch()),
            'walletBalance' => $walletBalance,
        ]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendJson(['error' => 'Refund failed.', 'message' => $e->getMessage()], 500);
    }
}

// 6. Sellers
if ($path === '/api/sellers' && $method === 'GET') {
    $rows = $pdo->query('SELECT * FROM sellers ORDER BY joined_at DESC')->fetchAll();
    sendJson([
        'sellers' => array_map(static fn (array $r): array => [
            'id' => $r['id'],
            'name' => $r['name'],
            'email' => $r['email'],
            'category' => $r['category'],
            'rating' => (float) $r['rating'],
            'status' => $r['status'],
            'joinedAt' => $r['joined_at'],
        ], $rows),
    ]);
}

if ($path === '/api/sellers' && $method === 'POST') {
    $body = getJsonBody();
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    if ($name === '' || $email === '') {
        sendJson(['error' => 'Seller name and email are required.'], 422);
    }

    $id = generateId('sel');
    $category = trim((string) ($body['category'] ?? 'General')) ?: 'General';
    $joinedAt = gmdate('Y-m-d');

    $pdo->prepare(
        'INSERT INTO sellers (id, name, email, category, rating, status, joined_at)
         VALUES (:id, :name, :email, :category, 4.5, :status, :joined_at)'
    )->execute([
        ':id' => $id,
        ':name' => $name,
        ':email' => $email,
        ':category' => $category,
        ':status' => 'PENDING',
        ':joined_at' => $joinedAt,
    ]);

    addAuditLog($pdo, 'SELLER_ADDED', "Onboarded seller \"{$name}\" (PENDING)");
    sendJson([
        'seller' => [
            'id' => $id,
            'name' => $name,
            'email' => $email,
            'category' => $category,
            'rating' => 4.5,
            'status' => 'PENDING',
            'joinedAt' => $joinedAt,
        ],
    ], 201);
}

if (preg_match('#^/api/sellers/([^/]+)$#', $path, $m) && $method === 'PATCH') {
    $sellerId = urldecode($m[1]);
    $body = getJsonBody();
    $status = strtoupper(trim((string) ($body['status'] ?? '')));
    if (!in_array($status, ['APPROVED', 'PENDING', 'SUSPENDED'], true)) {
        sendJson(['error' => 'Invalid seller status.'], 422);
    }

    $stmt = $pdo->prepare('SELECT name FROM sellers WHERE id = :id');
    $stmt->execute([':id' => $sellerId]);
    $name = $stmt->fetchColumn();
    if ($name === false) {
        sendJson(['error' => 'Seller not found.'], 404);
    }

    $pdo->prepare('UPDATE sellers SET status = :status WHERE id = :id')->execute([
        ':status' => $status,
        ':id' => $sellerId,
    ]);
    addAuditLog($pdo, 'SELLER_STATUS', "Changed seller \"{$name}\" status to {$status}");
    sendJson(['ok' => true, 'id' => $sellerId, 'status' => $status]);
}

// 7. Reviews
if ($path === '/api/reviews' && $method === 'GET') {
    $productId = trim((string) ($_GET['productId'] ?? ''));
    if ($productId === '') {
        sendJson(['reviews' => []]);
    }

    $stmt = $pdo->prepare('SELECT * FROM reviews WHERE product_id = :pid ORDER BY created_at DESC');
    $stmt->execute([':pid' => $productId]);
    $rows = $stmt->fetchAll();

    sendJson([
        'reviews' => array_map(static fn (array $r): array => [
            'id' => $r['id'],
            'productId' => $r['product_id'],
            'author' => $r['author'],
            'rating' => (int) $r['rating'],
            'comment' => $r['comment'],
            'createdAt' => substr($r['created_at'], 0, 10),
        ], $rows),
    ]);
}

if ($path === '/api/reviews' && $method === 'POST') {
    $body = getJsonBody();
    $productId = trim((string) ($body['productId'] ?? ''));
    $comment = trim((string) ($body['comment'] ?? ''));
    $author = trim((string) ($body['author'] ?? 'MarketHub Shopper')) ?: 'MarketHub Shopper';
    $rating = max(1, min(5, (int) ($body['rating'] ?? 5)));

    if ($productId === '' || $comment === '') {
        sendJson(['error' => 'productId and comment are required.'], 422);
    }

    $id = generateId('rev');
    $createdAt = gmdate('c');
    $pdo->prepare(
        'INSERT INTO reviews (id, product_id, author, rating, comment, created_at)
         VALUES (:id, :pid, :author, :rating, :comment, :created_at)'
    )->execute([
        ':id' => $id,
        ':pid' => $productId,
        ':author' => $author,
        ':rating' => $rating,
        ':comment' => $comment,
        ':created_at' => $createdAt,
    ]);

    sendJson([
        'review' => [
            'id' => $id,
            'productId' => $productId,
            'author' => $author,
            'rating' => $rating,
            'comment' => $comment,
            'createdAt' => substr($createdAt, 0, 10),
        ],
    ], 201);
}

// 8. Settings & Audit Logs
if ($path === '/api/settings' && $method === 'GET') {
    sendJson([
        'commissionRate' => (int) getSetting($pdo, 'commission_rate', '10'),
        'walletBalance' => (int) getSetting($pdo, 'wallet_balance', '25000'),
    ]);
}

if ($path === '/api/settings' && $method === 'PATCH') {
    $body = getJsonBody();
    if (array_key_exists('commissionRate', $body)) {
        $rate = max(0, min(50, (int) $body['commissionRate']));
        setSetting($pdo, 'commission_rate', (string) $rate);
        addAuditLog($pdo, 'COMMISSION_UPDATED', "Updated platform commission rate to {$rate}%");
    }
    sendJson([
        'commissionRate' => (int) getSetting($pdo, 'commission_rate', '10'),
    ]);
}

if ($path === '/api/audit-logs' && $method === 'GET') {
    $rows = $pdo->query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100')->fetchAll();
    sendJson([
        'logs' => array_map(static fn (array $r): array => [
            'id' => $r['id'],
            'action' => $r['action'],
            'detail' => $r['detail'],
            'timestamp' => $r['created_at'],
        ], $rows),
    ]);
}

if ($path === '/api/audit-logs' && $method === 'DELETE') {
    $pdo->exec('DELETE FROM audit_logs');
    sendJson(['ok' => true]);
}

sendJson(['error' => 'Endpoint not found', 'method' => $method, 'path' => $path], 404);
