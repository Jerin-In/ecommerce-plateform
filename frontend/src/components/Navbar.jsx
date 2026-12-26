import { useCart } from "../context/CartContext";
import { usePayment } from "../context/PaymentContext";

function Navbar({ onShowHome, onShowCart, onShowOrders, currentPage }) {
  const { cartCount } = useCart();
  const { walletBalance, orders } = usePayment();

  return (
    <header className="navbar">
      <h2 className="logo" onClick={onShowHome}>
        MarketHub
      </h2>

      <nav className="navbar-links">
        <button
          type="button"
          className="wallet-pill"
          onClick={onShowOrders}
          title="Simulated local test money wallet"
        >
          Test Wallet: ₹{walletBalance.toLocaleString("en-IN")}
        </button>

        <button
          type="button"
          className={currentPage === "home" ? "active" : ""}
          onClick={onShowHome}
        >
          Home
        </button>

        <button
          type="button"
          className={currentPage === "orders" ? "active" : ""}
          onClick={onShowOrders}
        >
          Orders ({orders.length})
        </button>

        <button
          type="button"
          className={currentPage === "cart" ? "active" : ""}
          onClick={onShowCart}
        >
          Cart ({cartCount})
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
