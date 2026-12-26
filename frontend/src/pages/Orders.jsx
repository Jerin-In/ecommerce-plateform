import { usePayment } from "../context/PaymentContext";
import { getGoogleMapsLink } from "../utils/googleMaps";

function formatOrderDate(isoString) {
  try {
    return new Date(isoString).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return isoString;
  }
}

function Orders({ onContinueShopping }) {
  const { walletBalance, orders, addTestFunds, resetWallet, refundOrder } =
    usePayment();

  return (
    <main className="orders-page">
      <div className="orders-header">
        <div>
          <h1>Orders & Test Wallet</h1>
          <p className="muted-label">
            All transactions use local fake money stored in your browser.
          </p>
        </div>

        <div className="wallet-card">
          <div>
            <span className="test-mode-badge">FAKE MONEY</span>
            <div className="wallet-balance-value">
              ₹{walletBalance.toLocaleString("en-IN")}
            </div>
          </div>
          <div className="wallet-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => addTestFunds(10000)}
            >
              + Add ₹10,000
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={resetWallet}
            >
              Reset (₹25,000)
            </button>
          </div>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="empty-cart">
          <h2>No orders yet</h2>
          <p>Add products to your cart and test the local payment gateway.</p>
          <button onClick={onContinueShopping}>Start Shopping</button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-card-top">
                <div>
                  <h3>Order {order.id}</h3>
                  <p className="order-meta">
                    Txn: <code>{order.transactionId}</code> •{" "}
                    {formatOrderDate(order.createdAt)}
                  </p>
                </div>
                <span className={`status-badge status-${order.status.toLowerCase()}`}>
                  {order.status}
                </span>
              </div>

              <div className="order-items-list">
                {order.items.map((item, idx) => (
                  <div
                    className="order-item-row"
                    key={`${order.id}-${item.id}-${idx}`}
                  >
                    <span>
                      {item.name}
                      {item.variant ? ` (${item.variant})` : ""} ×{" "}
                      {item.quantity}
                    </span>
                    <strong>
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </strong>
                  </div>
                ))}
              </div>

              {order.deliveryLocation && (
                <p className="order-meta order-address-line">
                  📍{" "}
                  {[
                    order.deliveryLocation.houseFlat,
                    order.deliveryLocation.landmark,
                    order.deliveryLocation.formattedAddress,
                  ]
                    .filter(Boolean)
                    .join(", ")}{" "}
                  <a
                    href={getGoogleMapsLink(
                      order.deliveryLocation.lat,
                      order.deliveryLocation.lng
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="maps-link"
                  >
                    Google Maps ↗
                  </a>
                </p>
              )}

              {order.failureReason && (
                <p className="helper-text error">
                  Failure reason: {order.failureReason}
                </p>
              )}

              {order.refundId && (
                <p className="helper-text ok">
                  Refunded to Test Wallet • Ref: <code>{order.refundId}</code>
                </p>
              )}

              <div className="order-card-bottom">
                <div className="order-meta">
                  Method: <strong>{order.paymentLabel}</strong>
                  {order.couponCode && (
                    <>
                      {" "}
                      • Coupon: <strong>{order.couponCode}</strong> (-₹
                      {(order.discount || 0).toLocaleString("en-IN")})
                    </>
                  )}{" "}
                  • Total: <strong>₹{order.total.toLocaleString("en-IN")}</strong>
                </div>

                {order.status === "PAID" && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => refundOrder(order.id)}
                  >
                    Simulate Refund
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default Orders;
