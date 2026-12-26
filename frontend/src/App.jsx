import { useState } from "react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import { CartProvider, useCart } from "./context/CartContext";
import { PaymentProvider } from "./context/PaymentContext";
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
      />

      {currentPage === "home" && <Home onAddToCart={addToCart} />}

      {currentPage === "cart" && (
        <Cart
          onContinueShopping={() => setCurrentPage("home")}
          onViewOrders={() => setCurrentPage("orders")}
        />
      )}

      {currentPage === "orders" && (
        <Orders onContinueShopping={() => setCurrentPage("home")} />
      )}
    </div>
  );
}

function App() {
  return (
    <PaymentProvider>
      <CartProvider>
        <AppContent />
      </CartProvider>
    </PaymentProvider>
  );
}

export default App;
