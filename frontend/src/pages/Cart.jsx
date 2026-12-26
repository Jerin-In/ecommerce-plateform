import { useState } from "react";
import { useCart } from "../context/CartContext";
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

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);

  const shipping = subtotal === 0 || subtotal >= 999 ? 0 : 49;
  const total = subtotal + shipping;

  function handlePaymentSuccess(order) {
    setIsPaymentOpen(false);
    setCompletedOrder(order);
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
            <div>
              <span>Amount</span>
              <strong>₹{completedOrder.total.toLocaleString("en-IN")}</strong>
            </div>
          </div>

          <div className="receipt-actions">
            <button
              type="button"
              className="checkout-button"
              onClick={onViewOrders}
            >
              View Orders & Wallet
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
        <>
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.id}>
                <img src={item.image} alt={item.name} />

                <div className="cart-item-info">
                  <h3>{item.name}</h3>

                  <p>₹{item.price.toLocaleString("en-IN")}</p>
                  <div className="quantity-controls">
                    <button onClick={() => decreaseQuantity(item.id)}>-</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => increaseQuantity(item.id)}>+</button>
                    <button onClick={() => removeProduct(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
                <strong>
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </strong>
              </article>
            ))}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>
            <p className="summary-row">
              <span>Subtotal</span>
              <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
            </p>
            <p className="summary-row">
              <span>Shipping</span>
              <strong>{shipping === 0 ? "FREE" : `₹${shipping}`}</strong>
            </p>
            <h3 className="summary-row total">
              <span>Total</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </h3>
            <p className="helper-text">
              Free shipping on orders ₹999 and above. Checkout uses fake test
              money.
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
          />
        </>
      )}
    </main>
  );
}

export default Cart;
