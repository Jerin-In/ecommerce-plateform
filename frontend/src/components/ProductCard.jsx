import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";

function ProductCard({ product, onAddToCart, onSelectProduct }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const wishlisted = isWishlisted(product.id);
  const discountPercent =
    product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;
  const isOutOfStock = product.stock === 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  function handleWishlistClick(event) {
    event.stopPropagation();
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved "${product.name}" to Wishlist` : `Removed from Wishlist`,
      added ? "success" : "info"
    );
  }

  function handleAddClick(event) {
    event.stopPropagation();
    if (isOutOfStock) return;
    onAddToCart(product);
    showToast(`Added "${product.name}" to Cart`, "success");
  }

  return (
    <article
      className="product-card"
      onClick={() => onSelectProduct?.(product)}
    >
      <div className="product-image">
        <img
          className="product-photo"
          src={product.image}
          alt={product.name}
          loading="lazy"
        />

        {discountPercent > 0 && (
          <span className="discount-badge">-{discountPercent}%</span>
        )}

        {product.tag && <span className="product-tag-badge">{product.tag}</span>}

        <button
          type="button"
          className={`wishlist-heart-btn ${wishlisted ? "active" : ""}`}
          onClick={handleWishlistClick}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          {wishlisted ? "♥" : "♡"}
        </button>
      </div>

      <div className="product-info">
        <div className="product-meta-line">
          <span className="product-category">{product.category}</span>
          {product.brand && <span className="product-brand">{product.brand}</span>}
        </div>

        <h3 className="product-title-link">{product.name}</h3>

        <div className="rating-row">
          <span className="rating">★ {product.rating}</span>
          {product.reviewCount && (
            <span className="review-count">
              ({product.reviewCount.toLocaleString("en-IN")})
            </span>
          )}
        </div>

        <div className="price-row">
          <strong>₹{product.price.toLocaleString("en-IN")}</strong>
          <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
        </div>

        <div className="product-badges-row">
          {product.freeDelivery && (
            <span className="mini-badge free">Free Delivery</span>
          )}
          {isLowStock && (
            <span className="mini-badge low">Only {product.stock} left</span>
          )}
          {isOutOfStock && (
            <span className="mini-badge out">Out of Stock</span>
          )}
        </div>

        {product.seller && (
          <span className="seller-line">Seller: {product.seller}</span>
        )}

        <button
          type="button"
          className="add-button"
          onClick={handleAddClick}
          disabled={isOutOfStock}
        >
          {isOutOfStock ? "OUT OF STOCK" : "+ ADD TO CART"}
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
