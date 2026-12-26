import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES } from "../data/products";
import { useCatalog } from "../context/CatalogContext";
import ProductCard from "../components/ProductCard";
import ProductDetailsModal from "../components/ProductDetailsModal";

const PRICE_RANGES = [
  { id: "all", label: "Any Price", min: 0, max: Infinity },
  { id: "under1k", label: "Under ₹1,000", min: 0, max: 999 },
  { id: "1k-3k", label: "₹1,000 – ₹3,000", min: 1000, max: 3000 },
  { id: "3k-8k", label: "₹3,000 – ₹8,000", min: 3001, max: 8000 },
  { id: "above8k", label: "Above ₹8,000", min: 8001, max: Infinity },
];

const BATCH_SIZE = 16;

function Home({ onAddToCart }) {
  const { storefrontProducts: products, loadMoreCatalog } = useCatalog();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [priceRangeId, setPriceRangeId] = useState("all");
  const [minRating, setMinRating] = useState(0);
  const [minDiscount, setMinDiscount] = useState(0);
  const [freeDeliveryOnly, setFreeDeliveryOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("featured");
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);

  const loadMoreProducts = useCallback(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setIsLoadingMore(true);

    // Small delay gives smooth skeleton/loading feedback like a real API page fetch
    setTimeout(() => {
      loadMoreCatalog(BATCH_SIZE);
      setIsLoadingMore(false);
      loadingRef.current = false;
    }, 320);
  }, [loadMoreCatalog]);

  // True infinite scroll via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMoreProducts();
        }
      },
      { rootMargin: "260px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMoreProducts]);

  // Show Back-to-Top button after scrolling down
  useEffect(() => {
    function handleScroll() {
      setShowScrollTop(window.scrollY > 520);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const range =
      PRICE_RANGES.find((r) => r.id === priceRangeId) || PRICE_RANGES[0];

    const list = products.filter((product) => {
      if (selectedCategory !== "All" && product.category !== selectedCategory) {
        return false;
      }

      if (query) {
        const haystack = [
          product.name,
          product.brand,
          product.category,
          product.seller,
          product.tag,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (product.price < range.min || product.price > range.max) {
        return false;
      }

      if (minRating > 0 && product.rating < minRating) {
        return false;
      }

      if (minDiscount > 0) {
        const pct =
          product.oldPrice > product.price
            ? ((product.oldPrice - product.price) / product.oldPrice) * 100
            : 0;
        if (pct < minDiscount) return false;
      }

      if (freeDeliveryOnly && !product.freeDelivery) return false;
      if (inStockOnly && product.stock === 0) return false;

      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "rating") {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    if (sortBy === "discount") {
      const getPct = (p) =>
        p.oldPrice > p.price ? (p.oldPrice - p.price) / p.oldPrice : 0;
      return [...list].sort((a, b) => getPct(b) - getPct(a));
    }

    return list;
  }, [
    products,
    searchQuery,
    selectedCategory,
    priceRangeId,
    minRating,
    minDiscount,
    freeDeliveryOnly,
    inStockOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== "All" ||
    priceRangeId !== "all" ||
    minRating > 0 ||
    minDiscount > 0 ||
    freeDeliveryOnly ||
    inStockOnly ||
    sortBy !== "featured";

  function resetFilters() {
    setSearchQuery("");
    setSelectedCategory("All");
    setPriceRangeId("all");
    setMinRating(0);
    setMinDiscount(0);
    setFreeDeliveryOnly(false);
    setInStockOnly(false);
    setSortBy("featured");
  }

  return (
    <main className="home-page">
      <section className="hero-section">
        <h1>Welcome to MarketHub</h1>
        <p>
          Discover endless products with smart search, filters, wishlist,
          coupons, variants &amp; simulated payments.
        </p>

        <div className="hero-search-bar">
          <input
            type="text"
            className="field-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, brands, categories, or sellers..."
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </section>

      <section className="catalog-controls">
        <div className="category-pills" role="tablist" aria-label="Categories">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category}
              className={`category-pill ${
                selectedCategory === category ? "active" : ""
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="toolbar-row">
          <div className="toolbar-left">
            <button
              type="button"
              className={`secondary-btn ${showFilters ? "active-filter-btn" : ""}`}
              onClick={() => setShowFilters((prev) => !prev)}
            >
              {showFilters ? "Hide Filters" : "Advanced Filters"}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                className="chip-btn"
                onClick={resetFilters}
              >
                Reset All
              </button>
            )}

            <span className="order-meta">
              Showing <strong>{filteredProducts.length}</strong> of{" "}
              <strong>{products.length}</strong> loaded (∞ scroll)
            </span>
          </div>

          <div className="toolbar-right">
            <label htmlFor="sort-select" className="order-meta">
              Sort:
            </label>
            <select
              id="sort-select"
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="discount">Biggest Discount</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <div className="advanced-filters-panel">
            <div>
              <label htmlFor="price-filter" className="field-label">
                Price Range
              </label>
              <select
                id="price-filter"
                className="field-input"
                value={priceRangeId}
                onChange={(e) => setPriceRangeId(e.target.value)}
              >
                {PRICE_RANGES.map((range) => (
                  <option key={range.id} value={range.id}>
                    {range.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rating-filter" className="field-label">
                Minimum Rating
              </label>
              <select
                id="rating-filter"
                className="field-input"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
              >
                <option value={0}>Any Rating</option>
                <option value={4}>4.0★ &amp; above</option>
                <option value={4.5}>4.5★ &amp; above</option>
              </select>
            </div>

            <div>
              <label htmlFor="discount-filter" className="field-label">
                Discount
              </label>
              <select
                id="discount-filter"
                className="field-input"
                value={minDiscount}
                onChange={(e) => setMinDiscount(Number(e.target.value))}
              >
                <option value={0}>Any Discount</option>
                <option value={20}>20% off or more</option>
                <option value={35}>35% off or more</option>
              </select>
            </div>

            <div className="filter-checkboxes">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={freeDeliveryOnly}
                  onChange={(e) => setFreeDeliveryOnly(e.target.checked)}
                />
                Free Delivery only
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                />
                In Stock only
              </label>
            </div>
          </div>
        )}
      </section>

      <section className="products-heading">
        {filteredProducts.length === 0 ? (
          <div className="empty-cart">
            <h2>No matching products yet</h2>
            <p>
              Try relaxing your filters or load more products from the infinite
              catalog.
            </p>
            <div className="receipt-actions">
              <button type="button" onClick={loadMoreProducts}>
                Load More Products
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onSelectProduct={setSelectedProduct}
              />
            ))}
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} className="infinite-scroll-footer">
          {isLoadingMore ? (
            <div className="loading-more-pill">
              <span className="spinner dark-spinner" aria-hidden="true" />
              Loading more products...
            </div>
          ) : (
            <button
              type="button"
              className="secondary-btn load-more-btn"
              onClick={loadMoreProducts}
            >
              Load More Products (+{BATCH_SIZE}) • {products.length} Loaded
            </button>
          )}
        </div>
      </section>

      {showScrollTop && (
        <button
          type="button"
          className="scroll-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll back to top"
          title="Back to top"
        >
          ↑ Top
        </button>
      )}

      <ProductDetailsModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={onAddToCart}
      />
    </main>
  );
}

export default Home;
