import { useEffect, useState } from "react";
import { useWishlist } from "../context/WishlistContext";
import { useToast } from "../context/ToastContext";
import { apiRequest } from "../utils/api";

const REVIEWS_STORAGE_KEY = "markethub_product_reviews";

function readAllReviews() {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveReviewForProduct(productId, review) {
  const all = readAllReviews();
  const existing = Array.isArray(all[productId]) ? all[productId] : [];
  all[productId] = [review, ...existing];
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
  return all[productId];
}

function ProductDetailsDialog({ product, onClose, onAddToCart }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [selectedVariant, setSelectedVariant] = useState(
    product.variants?.[0] ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState(() => {
    const all = readAllReviews();
    return Array.isArray(all[product.id]) ? all[product.id] : [];
  });
  const [reviewerName, setReviewerName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/reviews?productId=${encodeURIComponent(product.id)}`).then(
      (res) => {
        if (active && res.ok && Array.isArray(res.data?.reviews)) {
          setReviews(res.data.reviews);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [product.id]);

  const wishlisted = isWishlisted(product.id);
  const isOutOfStock = product.stock === 0;
  const maxQty = isOutOfStock ? 1 : Math.min(product.stock ?? 10, 10);
  const savings = Math.max(0, product.oldPrice - product.price);
  const discountPercent =
    product.oldPrice > product.price
      ? Math.round((savings / product.oldPrice) * 100)
      : 0;

  function handleAddToCart() {
    if (isOutOfStock) return;
    onAddToCart(product, { variant: selectedVariant, quantity });
    showToast(
      `Added ${quantity} × "${product.name}"${selectedVariant ? ` (${selectedVariant})` : ""} to Cart`,
      "success"
    );
    onClose();
  }

  function handleToggleWishlist() {
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved "${product.name}" to Wishlist` : `Removed from Wishlist`,
      added ? "success" : "info"
    );
  }

  function handleSubmitReview(event) {
    event.preventDefault();
    if (!reviewComment.trim()) {
      showToast("Write a short review before submitting.", "error");
      return;
    }

    const newReview = {
      id: `${Date.now()}`,
      author: reviewerName.trim() || "MarketHub Shopper",
      rating: reviewRating,
      comment: reviewComment.trim(),
      createdAt: new Date().toLocaleDateString("en-IN", { dateStyle: "medium" }),
    };

    const updated = saveReviewForProduct(product.id, newReview);
    setReviews(updated);
    setReviewerName("");
    setReviewComment("");
    setReviewRating(5);
    showToast("Thanks! Your review has been posted.", "success");

    apiRequest("/reviews", {
      method: "POST",
      body: JSON.stringify({
        productId: String(product.id),
        author: newReview.author,
        rating: newReview.rating,
        comment: newReview.comment,
      }),
    }).then((res) => {
      if (res.ok && res.data?.review) {
        setReviews((prev) => [
          res.data.review,
          ...prev.filter((item) => item.id !== newReview.id),
        ]);
      }
    });
  }

  return (
    <div
      className="payment-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="payment-modal product-detail-modal">
        <div className="payment-header">
          <div>
            <div className="product-meta-line">
              <span className="product-category">{product.category}</span>
              {product.brand && (
                <span className="product-brand">{product.brand}</span>
              )}
              {product.tag && (
                <span className="test-mode-badge compact-badge">
                  {product.tag}
                </span>
              )}
            </div>
            <h2 id="product-detail-title">{product.name}</h2>
          </div>
          <button
            type="button"
            className="payment-close-btn"
            onClick={onClose}
            aria-label="Close product details"
          >
            ✕
          </button>
        </div>

        <div className="detail-grid">
          <div className="detail-image-wrap">
            <img src={product.image} alt={product.name} />
            {discountPercent > 0 && (
              <span className="discount-badge">-{discountPercent}%</span>
            )}
          </div>

          <div className="detail-info">
            <div className="rating-row">
              <span className="rating">★ {product.rating}</span>
              <span className="review-count">
                {(product.reviewCount || 0) + reviews.length} ratings
              </span>
              {product.seller && (
                <span className="seller-pill">Sold by {product.seller}</span>
              )}
            </div>

            <div className="detail-price-box">
              <strong>₹{product.price.toLocaleString("en-IN")}</strong>
              <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
              {savings > 0 && (
                <span className="savings-text">
                  Save ₹{savings.toLocaleString("en-IN")} ({discountPercent}% off)
                </span>
              )}
            </div>

            <p className="detail-description">{product.description}</p>

            {product.variants?.length > 0 && (
              <div className="detail-section">
                <span className="field-label">Select Variant</span>
                <div className="variant-pills">
                  {product.variants.map((variant) => (
                    <button
                      key={variant}
                      type="button"
                      className={`chip-btn variant-pill ${
                        selectedVariant === variant ? "active" : ""
                      }`}
                      onClick={() => setSelectedVariant(variant)}
                    >
                      {variant}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="detail-stock-row">
              <span
                className={`mini-badge ${
                  isOutOfStock
                    ? "out"
                    : product.stock <= 5
                    ? "low"
                    : "free"
                }`}
              >
                {isOutOfStock
                  ? "Out of Stock"
                  : product.stock <= 5
                  ? `Hurry! Only ${product.stock} left`
                  : `In Stock (${product.stock} available)`}
              </span>
              {product.freeDelivery && (
                <span className="mini-badge free">Free Delivery</span>
              )}
            </div>

            <div className="detail-actions">
              <div className="quantity-controls detail-qty">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={isOutOfStock}
                >
                  -
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={isOutOfStock}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="pay-submit-btn"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                {isOutOfStock
                  ? "Out of Stock"
                  : `Add to Cart • ₹${(product.price * quantity).toLocaleString("en-IN")}`}
              </button>

              <button
                type="button"
                className={`secondary-btn wishlist-detail-btn ${
                  wishlisted ? "active" : ""
                }`}
                onClick={handleToggleWishlist}
              >
                {wishlisted ? "♥ Saved" : "♡ Save"}
              </button>
            </div>

            {product.highlights?.length > 0 && (
              <ul className="detail-highlights">
                {product.highlights.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <section className="reviews-section">
          <h3>Customer Reviews ({reviews.length})</h3>

          <form className="review-form" onSubmit={handleSubmitReview}>
            <div className="card-row">
              <input
                type="text"
                className="field-input"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Your name (optional)"
              />
              <select
                className="field-input"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                aria-label="Select rating"
              >
                <option value={5}>★★★★★ (5 - Excellent)</option>
                <option value={4}>★★★★☆ (4 - Good)</option>
                <option value={3}>★★★☆☆ (3 - Average)</option>
                <option value={2}>★★☆☆☆ (2 - Fair)</option>
                <option value={1}>★☆☆☆☆ (1 - Poor)</option>
              </select>
            </div>
            <div className="review-submit-row">
              <input
                type="text"
                className="field-input"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your feedback on this product..."
              />
              <button type="submit" className="secondary-btn">
                Post Review
              </button>
            </div>
          </form>

          {reviews.length === 0 ? (
            <p className="muted-label">
              No local reviews yet. Be the first to review this product!
            </p>
          ) : (
            <div className="reviews-list">
              {reviews.map((rev) => (
                <article key={rev.id} className="review-card">
                  <div className="review-card-top">
                    <strong>{rev.author}</strong>
                    <span className="rating">
                      {"★".repeat(rev.rating)}
                      {"☆".repeat(5 - rev.rating)}
                    </span>
                    <span className="order-meta">{rev.createdAt}</span>
                  </div>
                  <p>{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ProductDetailsModal({ product, onClose, onAddToCart }) {
  if (!product) return null;
  return (
    <ProductDetailsDialog
      key={product.id}
      product={product}
      onClose={onClose}
      onAddToCart={onAddToCart}
    />
  );
}

export default ProductDetailsModal;
