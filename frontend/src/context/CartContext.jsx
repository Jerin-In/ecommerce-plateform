import { createContext, useContext, useEffect, useState } from "react";

const CART_STORAGE_KEY = "markethub_cart";
const CartContext = createContext();

function getCartKey(item) {
  return item.cartKey || (item.variant ? `${item.id}__${item.variant}` : String(item.id));
}

function readCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  function addToCart(product, options = {}) {
    const variant = options.variant ?? product.variants?.[0] ?? null;
    const qtyToAdd = Math.max(1, Number(options.quantity) || 1);
    const cartKey = variant ? `${product.id}__${variant}` : String(product.id);

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => getCartKey(item) === cartKey);
      if (existingItem) {
        return prevCart.map((item) =>
          getCartKey(item) === cartKey
            ? { ...item, quantity: item.quantity + qtyToAdd }
            : item
        );
      }
      return [...prevCart, { ...product, variant, cartKey, quantity: qtyToAdd }];
    });
  }

  function increaseQuantity(keyOrId) {
    setCart((prevCart) =>
      prevCart.map((item) =>
        getCartKey(item) === String(keyOrId) || item.id === keyOrId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(keyOrId) {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          getCartKey(item) === String(keyOrId) || item.id === keyOrId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeProduct(keyOrId) {
    setCart((prevCart) =>
      prevCart.filter(
        (item) => getCartKey(item) !== String(keyOrId) && item.id !== keyOrId
      )
    );
  }

  function clearCart() {
    setCart([]);
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        subtotal,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeProduct,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
