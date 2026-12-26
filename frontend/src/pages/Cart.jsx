import { useState } from "react";
import { useCart } from "../context/CartContext";
import { useLocation } from "../context/LocationContext";
import { useToast } from "../context/ToastContext";
import { COUPONS, evaluateCoupon } from "../data/products";
import { getGoogleMapsLink } from "../utils/googleMaps";
import PaymentGatewayModal from "../components/PaymentGatewayModal";

function Cart({ onContinueShopping, onViewOrders }) {
  const {
    cart,
    subtotal,
    increaseQuantity,
    decreaseQuantity,
    removeProduct,
    clearCart,
  } = useCart();
  const { location, openModal: openLocationModal } = useLocation();
  const { showToast } = useToast();

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");

  const couponEval = appliedCouponCode
    ? evaluateCoupon(appliedCouponCode, subtotal)
    : { valid: false, discount: 0, freeShipping: false, coupon: null };

  const discount = couponEval.valid ? couponEval.discount : 0;
  const activeCouponCode = couponEval.valid ? couponEval.coupon.code : null;
  const shipping =
    subtotal === 0 || subtotal >= 999 || couponEval.freeShipping ? 0 : 49;
  const total = Math.max(0, subtotal - discount + shipping);

  function applyCouponCode(rawCode) {
    const res = evaluateCoupon(rawCode, subtotal);
    if (!res.valid) {
      setCouponError(res.error);
      return;
    }
    setCouponError("");
    setAppliedCouponCode(res.coupon.code);
    setCouponInput(res.coupon.code);
    showToast(`Coupon ${res.coupon.code} applied!`, "success");
  }

  function removeCoupon() {
    setAppliedCouponCode("");
    setCouponInput("");
    setCouponError("");
    showToast("Coupon removed.", "info");
  }

  function handlePaymentSuccess(order) {
    setIsPaymentOpen(false);
    setCompletedOrder(order);
    setAppliedCouponCode("");
    setCouponInput("");
    setCouponError("");
    clearCart();
  }

  if (completedOrder) {
    return (
      <main className="cart-page">
        <section className="receipt-card">
          <span className="test-mode-badge">TEST PAYMENT • FAKE MONEY</span>
          <div className="receipt-icon" aria-hidden="true">
            ✓
          </div>
          <h1>
            {completedOrder.status === "COD_PENDING"
              ? "Order Placed (COD)"
              : "Payment Successful!"}
          </h1>
          <p className="muted-label">
            Your simulated order has been saved locally.
          </p>

          <div className="receipt-details">
            <div>
              <span>Order ID</span>
              <code>{completedOrder.id}</code>
            </div>
            <div>
              <span>Transaction ID</span>
              <code>{completedOrder.transactionId}</code>
            </div>
            <div>
              <span>Status</span>
              <span
                className={`status-badge status-${completedOrder.status.toLowerCase()}`}
              >
                {completedOrder.status}
              </span>
            </div>
            <div>
              <span>Method</span>
              <strong>{completedOrder.paymentLabel}</strong>
            </div>
            {completedOrder.couponCode && (
              <div>
                <span>Coupon ({completedOrder.couponCode})</span>
                <strong className="savings-text">
                  -₹{(completedOrder.discount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            )}
            <div>
              <span>Amount</span>
              <strong>₹{completedOrder.total.toLocaleString("en-IN")}</strong>
            </div>
            {completedOrder.deliveryLocation && (
              <div>
                <span>Delivery</span>
                <strong>
                  {[
                    completedOrder.deliveryLocation.houseFlat,
                    completedOrder.deliveryLocation.city ||
                      completedOrder.deliveryLocation.formattedAddress,
                    completedOrder.deliveryLocation.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </strong>
              </div>
            )}
          </div>

          <div className="receipt-actions">
            <button
              type="button"
              className="checkout-button"
              onClick={onViewOrders}
            >
              View Orders &amp; Wallet
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setCompletedOrder(null);
                onContinueShopping();
              }}
            >
              Continue Shopping
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <h1>Shopping Cart</h1>
      {cart.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Add some products to get started.</p>

          <button onClick={onContinueShopping}>Continue Shopping</button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map((item) => {
              const key = item.cartKey || String(item.id);
              return (
                <article className="cart-item" key={key}>
                  <img src={item.image} alt={item.name} />

                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    {item.variant && (
                      <p className="order-meta">Variant: {item.variant}</p>
                    )}
                    <p>₹{item.price.toLocaleString("en-IN")}</p>
                    <div className="quantity-controls">
                      <button onClick={() => decreaseQuantity(key)}>-</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => increaseQuantity(key)}>+</button>
                      <button onClick={() => removeProduct(key)}>Remove</button>
                    </div>
                  </div>
                  <strong>
                    ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                  </strong>
                </article>
              );
            })}
          </div>

          <div className="cart-summary">
            <div className="delivery-address-box">
              <div className="summary-row">
                <strong>Delivery Location</strong>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={openLocationModal}
                >
                  {location ? "Change" : "Detect / Set"}
                </button>
              </div>
              {location ? (
                <>
                  <p className="order-meta">
                    {[
                      location.houseFlat,
                      location.landmark,
                      location.formattedAddress,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <a
                    href={getGoogleMapsLink(location.lat, location.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="maps-link"
                  >
                    View pin on Google Maps ↗
                  </a>
                </>
              ) : (
                <p className="helper-text">
                  No delivery location selected yet. Grant location permission
                  or search your area.
                </p>
              )}
            </div>

            <div className="coupon-box">
              <strong>Apply Coupon</strong>
              <div className="coupon-input-row">
                <input
                  type="text"
                  className="field-input"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError("");
                  }}
                  placeholder="Enter code (WELCOME10)"
                />
                {activeCouponCode ? (
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={removeCoupon}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => applyCouponCode(couponInput)}
                  >
                    Apply
                  </button>
                )}
              </div>

              {couponError && (
                <p className="helper-text error">{couponError}</p>
              )}
              {appliedCouponCode && !couponEval.valid && (
                <p className="helper-text error">{couponEval.error}</p>
              )}
              {activeCouponCode && (
                <p className="helper-text ok">
                  Applied <strong>{activeCouponCode}</strong>:{" "}
                  {couponEval.coupon.label}
                </p>
              )}

              <div className="quick-fill-row">
                {COUPONS.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    className={`chip-btn ${
                      activeCouponCode === c.code ? "active-chip" : ""
                    }`}
                    onClick={() => applyCouponCode(c.code)}
                    title={c.label}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>

            <h2>Order Summary</h2>
            <p className="summary-row">
              <span>Subtotal</span>
              <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
            </p>
            {discount > 0 && (
              <p className="summary-row">
                <span>Coupon Discount ({activeCouponCode})</span>
                <strong className="savings-text">
                  -₹{discount.toLocaleString("en-IN")}
                </strong>
              </p>
            )}
            <p className="summary-row">
              <span>Shipping</span>
              <strong>{shipping === 0 ? "FREE" : `₹${shipping}`}</strong>
            </p>
            <h3 className="summary-row total">
              <span>Total</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </h3>
            <p className="helper-text">
              Free shipping on orders ₹999+ or with code FREESHIP. Checkout uses
              fake test money.
            </p>
            <button
              className="checkout-button full-width"
              onClick={() => setIsPaymentOpen(true)}
            >
              Proceed to Checkout
            </button>
          </div>

          <PaymentGatewayModal
            isOpen={isPaymentOpen}
            onClose={() => setIsPaymentOpen(false)}
            onSuccess={handlePaymentSuccess}
            items={cart}
            subtotal={subtotal}
            shipping={shipping}
            total={total}
            discount={discount}
            couponCode={activeCouponCode}
            deliveryLocation={location}
          />
        </div>
      )}
    </main>
  );
}

export default Cart;
