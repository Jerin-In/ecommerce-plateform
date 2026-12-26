# MarketHub PHP REST API Backend

Lightweight PHP 8.3 REST API using **PDO + SQLite** by default (zero MySQL setup needed), with optional MySQL schema included in `database/schema_mysql.sql`.

## Start the PHP Server (Windows + XAMPP)

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend backend/index.php
```

Health check: http://127.0.0.1:8000/api/health

The SQLite database file (`backend/storage/markethub.sqlite`) is created and seeded automatically on the first request.

## Main Endpoints

- `GET /api/health`
- `GET /api/products` | `POST /api/products` | `PATCH /api/products/{id}` | `DELETE /api/products/{id}`
- `GET /api/orders` | `POST /api/orders/checkout` | `PATCH /api/orders/{id}/status` | `POST /api/orders/{id}/refund`
- `GET /api/wallet` | `POST /api/wallet/topup` | `POST /api/wallet/reset`
- `GET /api/sellers` | `POST /api/sellers` | `PATCH /api/sellers/{id}`
- `GET /api/reviews?productId=...` | `POST /api/reviews`
- `GET /api/settings` | `PATCH /api/settings`
- `GET /api/audit-logs` | `DELETE /api/audit-logs`
- `GET /api/coupons` | `POST /api/coupons/validate`
