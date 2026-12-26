<?php
declare(strict_types=1);

function sendJson(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function generateId(string $prefix): string
{
    $rand = strtoupper(bin2hex(random_bytes(3)));
    $tail = substr((string) round(microtime(true) * 1000), -4);
    return "{$prefix}_{$tail}{$rand}";
}

function addAuditLog(PDO $pdo, string $action, string $detail): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO audit_logs (id, action, detail, created_at) VALUES (:id, :action, :detail, :created_at)'
    );
    $stmt->execute([
        ':id' => generateId('log'),
        ':action' => $action,
        ':detail' => $detail,
        ':created_at' => gmdate('c'),
    ]);
}

function getCouponsList(): array
{
    return [
        [
            'code' => 'WELCOME10',
            'label' => '10% off (up to ₹500)',
            'type' => 'percent',
            'value' => 10,
            'maxDiscount' => 500,
            'minOrder' => 0,
        ],
        [
            'code' => 'SAVE200',
            'label' => 'Flat ₹200 off (min ₹1,499)',
            'type' => 'flat',
            'value' => 200,
            'minOrder' => 1499,
        ],
        [
            'code' => 'MEGA20',
            'label' => '20% off (min ₹3,000, up to ₹1,000)',
            'type' => 'percent',
            'value' => 20,
            'maxDiscount' => 1000,
            'minOrder' => 3000,
        ],
        [
            'code' => 'FREESHIP',
            'label' => 'Free delivery on any order',
            'type' => 'shipping',
            'value' => 0,
            'minOrder' => 0,
        ],
    ];
}

function evaluateCouponCode(?string $code, int $subtotal): array
{
    $cleaned = strtoupper(trim((string) $code));
    if ($cleaned === '') {
        return ['valid' => false, 'discount' => 0, 'freeShipping' => false, 'coupon' => null, 'error' => 'Enter a coupon code.'];
    }

    $matched = null;
    foreach (getCouponsList() as $c) {
        if ($c['code'] === $cleaned) {
            $matched = $c;
            break;
        }
    }

    if ($matched === null) {
        return [
            'valid' => false,
            'discount' => 0,
            'freeShipping' => false,
            'coupon' => null,
            'error' => 'Invalid coupon code. Try WELCOME10, SAVE200, MEGA20, or FREESHIP.',
        ];
    }

    if ($subtotal < $matched['minOrder']) {
        return [
            'valid' => false,
            'discount' => 0,
            'freeShipping' => false,
            'coupon' => null,
            'error' => 'Minimum order ₹' . number_format($matched['minOrder']) . ' required for ' . $matched['code'] . '.',
        ];
    }

    $discount = 0;
    if ($matched['type'] === 'flat') {
        $discount = min((int) $matched['value'], $subtotal);
    } elseif ($matched['type'] === 'percent') {
        $discount = (int) round(($subtotal * (int) $matched['value']) / 100);
        if (isset($matched['maxDiscount'])) {
            $discount = min($discount, (int) $matched['maxDiscount']);
        }
    }

    return [
        'valid' => true,
        'discount' => $discount,
        'freeShipping' => $matched['type'] === 'shipping',
        'coupon' => $matched,
        'error' => '',
    ];
}

function detectCardBrand(string $digits): string
{
    if (preg_match('/^4/', $digits)) {
        return 'Visa';
    }
    if (preg_match('/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/', $digits)) {
        return 'Mastercard';
    }
    if (preg_match('/^3[47]/', $digits)) {
        return 'Amex';
    }
    if (preg_match('/^(60|65|81|82|508)/', $digits)) {
        return 'RuPay';
    }
    return 'Card';
}

function luhnCheck(string $cardNumber): bool
{
    $digits = preg_replace('/\D/', '', $cardNumber) ?? '';
    $len = strlen($digits);
    if ($len < 13 || $len > 19) {
        return false;
    }

    $sum = 0;
    $shouldDouble = false;
    for ($i = $len - 1; $i >= 0; $i--) {
        $digit = (int) $digits[$i];
        if ($shouldDouble) {
            $digit *= 2;
            if ($digit > 9) {
                $digit -= 9;
            }
        }
        $sum += $digit;
        $shouldDouble = !$shouldDouble;
    }

    return $sum % 10 === 0;
}

function validateCardDetails(array $details): ?string
{
    $name = trim((string) ($details['name'] ?? ''));
    $number = (string) ($details['number'] ?? '');
    $expiry = trim((string) ($details['expiry'] ?? ''));
    $cvv = trim((string) ($details['cvv'] ?? ''));
    $digits = preg_replace('/\D/', '', $number) ?? '';

    if (strlen($name) < 2) {
        return 'Enter the cardholder name.';
    }
    if (strlen($digits) < 13 || !luhnCheck($digits)) {
        return 'Invalid card number (failed Luhn check).';
    }
    if (!preg_match('/^(\d{2})\/(\d{2})$/', $expiry, $matches)) {
        return 'Use MM/YY expiry format.';
    }

    $month = (int) $matches[1];
    $year = 2000 + (int) $matches[2];
    $currentYear = (int) gmdate('Y');
    $currentMonth = (int) gmdate('n');

    if ($month < 1 || $month > 12) {
        return 'Expiry month must be between 01 and 12.';
    }
    if ($year < $currentYear || ($year === $currentYear && $month < $currentMonth)) {
        return 'This test card is expired.';
    }
    if (!preg_match('/^\d{3,4}$/', $cvv)) {
        return 'CVV must be 3 or 4 digits.';
    }

    return null;
}

function validateUpiId(string $upiId): ?string
{
    $cleaned = trim($upiId);
    if ($cleaned === '') {
        return 'Enter a test UPI ID (e.g. success@upi).';
    }
    if (!preg_match('/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/', $cleaned)) {
        return 'Invalid UPI ID format. Example: yourname@upi';
    }
    return null;
}

function formatProductRow(array $row): array
{
    return [
        'id' => is_numeric($row['id']) ? (int) $row['id'] : $row['id'],
        'name' => $row['name'],
        'brand' => $row['brand'],
        'seller' => $row['seller'],
        'category' => $row['category'],
        'price' => (int) $row['price'],
        'oldPrice' => (int) $row['old_price'],
        'image' => $row['image'],
        'rating' => (float) $row['rating'],
        'reviewCount' => (int) $row['review_count'],
        'stock' => (int) $row['stock'],
        'tag' => $row['tag'],
        'freeDelivery' => (bool) $row['free_delivery'],
        'variants' => json_decode((string) ($row['variants_json'] ?? '[]'), true) ?: [],
        'description' => $row['description'],
        'highlights' => json_decode((string) ($row['highlights_json'] ?? '[]'), true) ?: [],
        'approved' => (bool) $row['approved'],
        'isCustom' => (bool) $row['is_custom'],
    ];
}

function formatOrderRow(array $row): array
{
    $delivery = null;
    if (!empty($row['delivery_json'])) {
        $decoded = json_decode((string) $row['delivery_json'], true);
        if (is_array($decoded)) {
            $delivery = $decoded;
        }
    }

    return [
        'id' => $row['id'],
        'transactionId' => $row['transaction_id'],
        'createdAt' => $row['created_at'],
        'status' => $row['status'],
        'method' => $row['method'],
        'paymentLabel' => $row['payment_label'],
        'failureReason' => $row['failure_reason'] ?: null,
        'refundId' => $row['refund_id'] ?: null,
        'refundedAt' => $row['refunded_at'] ?: null,
        'subtotal' => (int) $row['subtotal'],
        'shipping' => (int) $row['shipping'],
        'discount' => (int) $row['discount'],
        'couponCode' => $row['coupon_code'] ?: null,
        'total' => (int) $row['total'],
        'items' => json_decode((string) ($row['items_json'] ?? '[]'), true) ?: [],
        'deliveryLocation' => $delivery,
        'isTestMode' => true,
        'backend' => 'php',
    ];
}
