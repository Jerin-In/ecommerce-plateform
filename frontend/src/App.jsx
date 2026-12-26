import { useState } from "react";
import Navbar from "./components/Navbar";
import LocationPickerModal from "./components/LocationPickerModal";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import Wishlist from "./pages/Wishlist";
import Admin from "./pages/Admin";
import { CartProvider, useCart } from "./context/CartContext";
import { PaymentProvider } from "./context/PaymentContext";
import { LocationProvider } from "./context/LocationContext";
import { WishlistProvider } from "./context/WishlistContext";
import { ToastProvider } from "./context/ToastContext";
import { CatalogProvider } from "./context/CatalogContext";
import "./App.css";

function AppContent() {
  const [currentPage, setCurrentPage] = useState("home");
  const { addToCart } = useCart();

  return (
    <div className="app">
      <Navbar
        currentPage={currentPage}
        onShowCart={() => setCurrentPage("cart")}
        onShowHome={() => setCurrentPage("home")}
        onShowOrders={() => setCurrentPage("orders")}
        onShowWishlist={() => setCurrentPage("wishlist")}
        onShowAdmin={() => setCurrentPage("admin")}
      />

      {currentPage === "home" && <Home onAddToCart={addToCart} />}

      {currentPage === "wishlist" && (
        <Wishlist
          onAddToCart={addToCart}
          onContinueShopping={() => setCurrentPage("home")}
        />
      )}

      {currentPage === "cart" && (
        <Cart
          onContinueShopping={() => setCurrentPage("home")}
          onViewOrders={() => setCurrentPage("orders")}
        />
      )}

      {currentPage === "orders" && (
        <Orders onContinueShopping={() => setCurrentPage("home")} />
      )}

      {currentPage === "admin" && (
        <Admin onOpenStorefront={() => setCurrentPage("home")} />
      )}

      <LocationPickerModal />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <LocationProvider>
        <CatalogProvider>
          <WishlistProvider>
            <PaymentProvider>
              <CartProvider>
                <AppContent />
              </CartProvider>
            </PaymentProvider>
          </WishlistProvider>
        </CatalogProvider>
      </LocationProvider>
    </ToastProvider>
  );
}

export default App;
