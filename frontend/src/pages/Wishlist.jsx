import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";

function Wishlist({ onAddToCart, onContinueShopping }) {
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const { showToast } = useToast();

  function handleMoveToCart(product) {
    if (product.stock === 0) {
      showToast(`"${product.name}" is currently out of stock.`, "error");
      return;
    }
    onAddToCart(product);
    removeFromWishlist(product.id);
    showToast(`Moved "${product.name}" to Cart`, "success");
  }

  return (
    <main className="orders-page">
      <div className="orders-header">
        <div>
          <h1>My Wishlist ({wishlist.length})</h1>
          <p className="muted-label">
            Save favorite items here and move them to your cart anytime.
          </p>
        </div>

        {wishlist.length > 0 && (
          <button
            type="button"
            className="chip-btn"
            onClick={() => {
              clearWishlist();
              showToast("Wishlist cleared.", "info");
            }}
          >
            Clear Wishlist
          </button>
        )}
      </div>

      {wishlist.length === 0 ? (
        <div className="empty-cart">
          <h2>Your wishlist is empty</h2>
          <p>Tap the ♡ icon on any product to save it for later.</p>
          <button onClick={onContinueShopping}>Explore Products</button>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image">
                <img
                  className="product-photo"
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                />
              </div>

              <div className="product-info">
                <span className="product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <div className="price-row">
                  <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                  <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                </div>

                <div className="wishlist-card-actions">
                  <button
                    type="button"
                    className="add-button"
                    onClick={() => handleMoveToCart(product)}
                    disabled={product.stock === 0}
                  >
                    {product.stock === 0 ? "OUT OF STOCK" : "Move to Cart"}
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      removeFromWishlist(product.id);
                      showToast("Removed from Wishlist", "info");
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default Wishlist;
