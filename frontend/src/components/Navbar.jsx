import { useCart } from "../context/CartContext";
import { usePayment } from "../context/PaymentContext";
import { useLocation } from "../context/LocationContext";
import { useWishlist } from "../context/WishlistContext";

function Navbar({
  onShowHome,
  onShowCart,
  onShowOrders,
  onShowWishlist,
  onShowAdmin,
  currentPage,
}) {
  const { cartCount } = useCart();
  const { walletBalance, orders } = usePayment();
  const { location, openModal } = useLocation();
  const { wishlistCount } = useWishlist();

  const shortLocation = location
    ? [
        location.city || location.formattedAddress?.split(",")[0],
        location.postalCode,
      ]
        .filter(Boolean)
        .join(" ")
    : "Select Location";

  return (
    <header className="navbar">
      <div className="navbar-left">
        <h2 className="logo" onClick={onShowHome}>
          MarketHub
        </h2>

        <button
          type="button"
          className="location-nav-btn"
          onClick={openModal}
          title={location?.formattedAddress || "Set your delivery location"}
        >
          <span className="location-nav-label">Deliver to</span>
          <strong>📍 {shortLocation}</strong>
        </button>
      </div>

      <nav className="navbar-links">
        <button
          type="button"
          className="wallet-pill"
          onClick={onShowOrders}
          title="Simulated local test money wallet"
        >
          Wallet: ₹{walletBalance.toLocaleString("en-IN")}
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
          className={currentPage === "wishlist" ? "active" : ""}
          onClick={onShowWishlist}
        >
          Wishlist ({wishlistCount})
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

        <button
          type="button"
          className={`admin-nav-btn ${currentPage === "admin" ? "active" : ""}`}
          onClick={onShowAdmin}
        >
          Admin
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
