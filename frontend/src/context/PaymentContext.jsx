import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../utils/api";
import {
  detectCardBrand,
  generateId,
  validateCardDetails,
  validateUpiId,
} from "../utils/paymentValidation";

const WALLET_STORAGE_KEY = "markethub_test_wallet_balance";
const ORDERS_STORAGE_KEY = "markethub_test_orders";
const DEFAULT_WALLET_BALANCE = 25000;

const PaymentContext = createContext();

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function PaymentProvider({ children }) {
  const [walletBalance, setWalletBalance] = useState(() => {
    const saved = readStorage(WALLET_STORAGE_KEY, DEFAULT_WALLET_BALANCE);
    return typeof saved === "number" && Number.isFinite(saved) && saved >= 0
      ? saved
      : DEFAULT_WALLET_BALANCE;
  });

  const [orders, setOrders] = useState(() => {
    const saved = readStorage(ORDERS_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [backendStatus, setBackendStatus] = useState({
    online: false,
    engine: "local",
    phpVersion: "",
  });

  useEffect(() => {
    try {
      localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(walletBalance));
    } catch {
      // Ignore storage quota errors
    }
  }, [walletBalance]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  // Hydrate wallet & orders from PHP REST API on startup
  useEffect(() => {
    let active = true;

    Promise.all([
      apiRequest("/health"),
      apiRequest("/wallet"),
      apiRequest("/orders"),
    ]).then(([healthRes, walletRes, ordersRes]) => {
      if (!active) return;

      if (healthRes.ok && healthRes.data?.ok) {
        setBackendStatus({
          online: true,
          engine: healthRes.data.database || "sqlite",
          phpVersion: healthRes.data.phpVersion || "",
        });
      }

      if (walletRes.ok && typeof walletRes.data?.balance === "number") {
        setWalletBalance(walletRes.data.balance);
      }

      if (ordersRes.ok && Array.isArray(ordersRes.data?.orders)) {
        setOrders(ordersRes.data.orders);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  function addTestFunds(amount = 10000) {
    setWalletBalance((prev) => prev + amount);
    apiRequest("/wallet/topup", {
      method: "POST",
      body: JSON.stringify({ amount }),
    }).then((res) => {
      if (res.ok && typeof res.data?.balance === "number") {
        setWalletBalance(res.data.balance);
      }
    });
  }

  function resetWallet() {
    setWalletBalance(DEFAULT_WALLET_BALANCE);
    apiRequest("/wallet/reset", { method: "POST" }).then((res) => {
      if (res.ok && typeof res.data?.balance === "number") {
        setWalletBalance(res.data.balance);
      }
    });
  }

  async function processPayment({
    method,
    details = {},
    items,
    subtotal,
    shipping,
    total,
    discount = 0,
    couponCode = null,
    deliveryLocation = null,
  }) {
    // Primary path: PHP backend transactional checkout
    const apiRes = await apiRequest("/orders/checkout", {
      method: "POST",
      body: JSON.stringify({
        method,
        details,
        items,
        couponCode,
        deliveryLocation,
      }),
    });

    if (!apiRes.networkError && apiRes.data?.order) {
      setBackendStatus((prev) => ({ ...prev, online: true }));
      if (typeof apiRes.data.walletBalance === "number") {
        setWalletBalance(apiRes.data.walletBalance);
      }
      setOrders((prev) => [apiRes.data.order, ...prev]);
      return {
        success: Boolean(apiRes.data.success),
        error: apiRes.data.error || "",
        order: apiRes.data.order,
      };
    }

    // Fallback when PHP server is offline
    await new Promise((resolve) => setTimeout(resolve, 900));

    let paymentStatus = "PAID";
    let paymentLabel = "";
    let failureReason = "";

    if (method === "wallet") {
      if (walletBalance < total) {
        failureReason = `Insufficient Test Wallet balance (Available: ₹${walletBalance.toLocaleString("en-IN")}).`;
      } else {
        setWalletBalance((prev) => prev - total);
        paymentLabel = "MarketHub Test Wallet";
      }
    } else if (method === "upi") {
      const upiError = validateUpiId(details.upiId || "");
      if (upiError) {
        failureReason = upiError;
      } else if (details.upiId.trim().toLowerCase().startsWith("fail@")) {
        failureReason = "Simulated UPI decline: transaction rejected by test bank.";
      } else {
        paymentLabel = `UPI • ${details.upiId.trim()}`;
      }
    } else if (method === "card") {
      const cardErrors = validateCardDetails(details);
      const firstError = Object.values(cardErrors)[0];
      const digits = (details.number || "").replace(/\D/g, "");
      if (firstError) {
        failureReason = firstError;
      } else if (digits.endsWith("0002")) {
        failureReason = "Simulated card decline: insufficient funds on test card.";
      } else {
        const brand = detectCardBrand(digits);
        const last4 = digits.slice(-4);
        paymentLabel = `${brand} •••• ${last4}`;
      }
    } else if (method === "cod") {
      paymentStatus = "COD_PENDING";
      paymentLabel = "Cash on Delivery (Test)";
    } else {
      failureReason = "Unsupported payment method.";
    }

    const order = {
      id: generateId("MH"),
      transactionId: generateId("pay_test"),
      createdAt: new Date().toISOString(),
      status: failureReason ? "FAILED" : paymentStatus,
      method,
      paymentLabel: failureReason ? method.toUpperCase() : paymentLabel,
      failureReason: failureReason || null,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        variant: item.variant || null,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
      })),
      subtotal,
      shipping,
      discount,
      couponCode,
      total,
      deliveryLocation,
      isTestMode: true,
    };

    setOrders((prev) => [order, ...prev]);
    return {
      success: !failureReason,
      error: failureReason,
      order,
    };
  }

  function refundOrder(orderId) {
    const target = orders.find((o) => o.id === orderId);
    const refundableStatuses = [
      "PAID",
      "PROCESSING",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
    ];
    if (!target || !refundableStatuses.includes(target.status)) return;

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: "REFUNDED",
              refundedAt: new Date().toISOString(),
              refundId: generateId("rfnd_test"),
            }
          : order
      )
    );
    if (target.method !== "cod") {
      setWalletBalance((prev) => prev + target.total);
    }

    apiRequest(`/orders/${encodeURIComponent(orderId)}/refund`, {
      method: "POST",
    }).then((res) => {
      if (res.ok && res.data?.order) {
        setOrders((prev) =>
          prev.map((order) => (order.id === orderId ? res.data.order : order))
        );
        if (typeof res.data.walletBalance === "number") {
          setWalletBalance(res.data.walletBalance);
        }
      }
    });
  }

  function updateOrderStatus(orderId, nextStatus) {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: nextStatus,
              statusUpdatedAt: new Date().toISOString(),
            }
          : order
      )
    );

    apiRequest(`/orders/${encodeURIComponent(orderId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    }).then((res) => {
      if (res.ok && res.data?.order) {
        setOrders((prev) =>
          prev.map((order) => (order.id === orderId ? res.data.order : order))
        );
      }
    });
  }

  return (
    <PaymentContext.Provider
      value={{
        walletBalance,
        orders,
        backendStatus,
        addTestFunds,
        resetWallet,
        processPayment,
        refundOrder,
        updateOrderStatus,
      }}
    >
      {children}
    </PaymentContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePayment() {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error("usePayment must be used within a PaymentProvider");
  }
  return context;
}
