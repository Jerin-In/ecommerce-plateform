import { useState } from "react";
import { usePayment } from "../context/PaymentContext";
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  validateCardDetails,
  validateUpiId,
} from "../utils/paymentValidation";

const PAYMENT_METHODS = [
  { id: "wallet", label: "Test Wallet" },
  { id: "upi", label: "UPI" },
  { id: "card", label: "Card" },
  { id: "cod", label: "COD" },
];

function PaymentGatewayModal({
  isOpen,
  onClose,
  onSuccess,
  items,
  subtotal,
  shipping,
  total,
  discount = 0,
  couponCode = null,
  deliveryLocation = null,
}) {
  const { walletBalance, addTestFunds, processPayment } = usePayment();
  const [method, setMethod] = useState("wallet");
  const [upiId, setUpiId] = useState("success@upi");
  const [card, setCard] = useState({
    name: "",
    number: "",
    expiry: "",
    cvv: "",
  });
  const [errors, setErrors] = useState({});
  const [processing, setProcessing] = useState(false);
  const [gatewayError, setGatewayError] = useState("");

  if (!isOpen) return null;

  const hasEnoughWalletBalance = walletBalance >= total;
  const cardBrand = detectCardBrand(card.number);

  function switchMethod(nextMethod) {
    if (processing) return;
    setMethod(nextMethod);
    setErrors({});
    setGatewayError("");
  }

  function fillCard(type) {
    setErrors({});
    setGatewayError("");
    if (type === "success") {
      setCard({
        name: "Test Customer",
        number: "4242 4242 4242 4242",
        expiry: "12/30",
        cvv: "123",
      });
    } else {
      setCard({
        name: "Test Customer",
        number: "4000 0000 0000 0002",
        expiry: "12/30",
        cvv: "123",
      });
    }
  }

  async function handlePay(event) {
    event.preventDefault();
    setGatewayError("");

    if (method === "upi") {
      const upiError = validateUpiId(upiId);
      if (upiError) {
        setErrors({ upiId: upiError });
        return;
      }
    } else if (method === "card") {
      const cardErrors = validateCardDetails(card);
      if (Object.keys(cardErrors).length > 0) {
        setErrors(cardErrors);
        return;
      }
    } else if (method === "wallet" && !hasEnoughWalletBalance) {
      setGatewayError(
        "Insufficient Test Wallet balance. Click '+ Add ₹10,000 Test Money' to top up."
      );
      return;
    }

    setErrors({});
    setProcessing(true);

    const details =
      method === "upi" ? { upiId } : method === "card" ? card : {};

    const result = await processPayment({
      method,
      details,
      items,
      subtotal,
      shipping,
      total,
      discount,
      couponCode,
      deliveryLocation,
    });

    setProcessing(false);

    if (result.success) {
      onSuccess(result.order);
    } else {
      setGatewayError(result.error || "Payment failed. Please try again.");
    }
  }

  return (
    <div
      className="payment-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !processing) onClose();
      }}
    >
      <div className="payment-modal">
        <div className="payment-header">
          <div>
            <span className="test-mode-badge">TEST MODE • FAKE MONEY</span>
            <h2 id="payment-modal-title">MarketHub Pay</h2>
            <p className="payment-subtitle">
              Local simulated checkout — no real money is charged
            </p>
          </div>
          <button
            type="button"
            className="payment-close-btn"
            onClick={onClose}
            disabled={processing}
            aria-label="Close payment gateway"
          >
            ✕
          </button>
        </div>

        <div className="payment-amount-bar">
          <span>Amount Payable</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </div>

        <div className="payment-tabs" role="tablist">
          {PAYMENT_METHODS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={method === tab.id}
              className={method === tab.id ? "active" : ""}
              onClick={() => switchMethod(tab.id)}
              disabled={processing}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handlePay} className="payment-form" noValidate>
          {method === "wallet" && (
            <div className="payment-panel">
              <div className="wallet-preview-row">
                <div>
                  <span className="muted-label">Available Test Balance</span>
                  <div className="wallet-balance-value">
                    ₹{walletBalance.toLocaleString("en-IN")}
                  </div>
                </div>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    addTestFunds(10000);
                    setGatewayError("");
                  }}
                  disabled={processing}
                >
                  + Add ₹10,000
                </button>
              </div>
              {hasEnoughWalletBalance ? (
                <p className="helper-text ok">
                  Balance after payment: ₹
                  {(walletBalance - total).toLocaleString("en-IN")}
                </p>
              ) : (
                <p className="helper-text error">
                  Need ₹{(total - walletBalance).toLocaleString("en-IN")} more
                  test money to pay with wallet.
                </p>
              )}
            </div>
          )}

          {method === "upi" && (
            <div className="payment-panel">
              <label className="field-label" htmlFor="upi-id-input">
                Test UPI ID
              </label>
              <input
                id="upi-id-input"
                type="text"
                className="field-input"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  setErrors({});
                  setGatewayError("");
                }}
                placeholder="success@upi"
                disabled={processing}
              />
              {errors.upiId && (
                <span className="field-error">{errors.upiId}</span>
              )}
              <div className="quick-fill-row">
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setUpiId("success@upi");
                    setErrors({});
                    setGatewayError("");
                  }}
                  disabled={processing}
                >
                  Use success@upi
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setUpiId("fail@upi");
                    setErrors({});
                    setGatewayError("");
                  }}
                  disabled={processing}
                >
                  Use fail@upi (Decline)
                </button>
              </div>
            </div>
          )}

          {method === "card" && (
            <div className="payment-panel">
              <div className="quick-fill-row top">
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => fillCard("success")}
                  disabled={processing}
                >
                  Fill Success Card (4242)
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => fillCard("decline")}
                  disabled={processing}
                >
                  Fill Decline Card (0002)
                </button>
              </div>

              <label className="field-label" htmlFor="card-name-input">
                Cardholder Name
              </label>
              <input
                id="card-name-input"
                type="text"
                className="field-input"
                value={card.name}
                onChange={(e) =>
                  setCard((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Test Customer"
                disabled={processing}
              />
              {errors.name && (
                <span className="field-error">{errors.name}</span>
              )}

              <label className="field-label" htmlFor="card-number-input">
                Card Number {card.number && <small>({cardBrand})</small>}
              </label>
              <input
                id="card-number-input"
                type="text"
                inputMode="numeric"
                className="field-input"
                value={card.number}
                onChange={(e) =>
                  setCard((prev) => ({
                    ...prev,
                    number: formatCardNumber(e.target.value),
                  }))
                }
                placeholder="4242 4242 4242 4242"
                disabled={processing}
              />
              {errors.number && (
                <span className="field-error">{errors.number}</span>
              )}

              <div className="card-row">
                <div>
                  <label className="field-label" htmlFor="card-expiry-input">
                    Expiry (MM/YY)
                  </label>
                  <input
                    id="card-expiry-input"
                    type="text"
                    inputMode="numeric"
                    className="field-input"
                    value={card.expiry}
                    onChange={(e) =>
                      setCard((prev) => ({
                        ...prev,
                        expiry: formatExpiry(e.target.value),
                      }))
                    }
                    placeholder="12/30"
                    disabled={processing}
                  />
                  {errors.expiry && (
                    <span className="field-error">{errors.expiry}</span>
                  )}
                </div>

                <div>
                  <label className="field-label" htmlFor="card-cvv-input">
                    CVV
                  </label>
                  <input
                    id="card-cvv-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    className="field-input"
                    value={card.cvv}
                    onChange={(e) =>
                      setCard((prev) => ({
                        ...prev,
                        cvv: e.target.value.replace(/\D/g, "").slice(0, 4),
                      }))
                    }
                    placeholder="123"
                    disabled={processing}
                  />
                  {errors.cvv && (
                    <span className="field-error">{errors.cvv}</span>
                  )}
                </div>
              </div>
              <p className="helper-text">
                Validates using Luhn check. Full card number and CVV are never
                stored.
              </p>
            </div>
          )}

          {method === "cod" && (
            <div className="payment-panel">
              <p className="helper-text">
                Place this test order with Cash on Delivery. No amount is
                deducted from your Test Wallet now; status will be marked as{" "}
                <strong>COD_PENDING</strong>.
              </p>
            </div>
          )}

          {gatewayError && (
            <div className="gateway-alert error" role="alert">
              {gatewayError}
            </div>
          )}

          <button
            type="submit"
            className="pay-submit-btn"
            disabled={processing}
          >
            {processing ? (
              <span className="processing-inline">
                <span className="spinner" aria-hidden="true" />
                Processing test payment...
              </span>
            ) : method === "cod" ? (
              `Place Test Order (₹${total.toLocaleString("en-IN")})`
            ) : (
              `Pay ₹${total.toLocaleString("en-IN")} (Fake Money)`
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default PaymentGatewayModal;
