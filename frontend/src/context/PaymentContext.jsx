import { createContext, useContext, useEffect, useState } from "react";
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

  useEffect(() => {
    try {
      localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(walletBalance));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [walletBalance]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [orders]);

  function addTestFunds(amount = 10000) {
    setWalletBalance((prev) => prev + amount);
  }

  function resetWallet() {
    setWalletBalance(DEFAULT_WALLET_BALANCE);
  }

  async function processPayment({
    method,
    details = {},
    items,
    subtotal,
    shipping,
    total,
  }) {
    // Simulate realistic gateway network latency (local only — no real API call)
    await new Promise((resolve) => setTimeout(resolve, 1200));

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
        // Never persist full card number or CVV — only brand + last 4 digits
        paymentLabel = `${brand} •••• ${last4}`;
      }
    } else if (method === "cod") {
      paymentStatus = "COD_PENDING";
      paymentLabel = "Cash on Delivery (Test)";
    } else {
      failureReason = "Unsupported payment method.";
    }

    const orderId = generateId("MH");
    const transactionId = generateId("pay_test");
    const createdAt = new Date().toISOString();

    if (failureReason) {
      const failedOrder = {
        id: orderId,
        transactionId,
        createdAt,
        status: "FAILED",
        method,
        paymentLabel: method.toUpperCase(),
        failureReason,
        items: items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        subtotal,
        shipping,
        total,
        isTestMode: true,
      };
      setOrders((prev) => [failedOrder, ...prev]);
      return { success: false, error: failureReason, order: failedOrder };
    }

    const order = {
      id: orderId,
      transactionId,
      createdAt,
      status: paymentStatus,
      method,
      paymentLabel,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
      })),
      subtotal,
      shipping,
      total,
      isTestMode: true,
    };

    setOrders((prev) => [order, ...prev]);
    return { success: true, order };
  }

  function refundOrder(orderId) {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status !== "PAID") return;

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
    setWalletBalance((prev) => prev + target.total);
  }

  return (
    <PaymentContext.Provider
      value={{
        walletBalance,
        orders,
        addTestFunds,
        resetWallet,
        processPayment,
        refundOrder,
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
