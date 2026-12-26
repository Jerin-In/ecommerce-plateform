import { useMemo, useState } from "react";
import { useCatalog } from "../context/CatalogContext";
import { usePayment } from "../context/PaymentContext";
import { useToast } from "../context/ToastContext";
import { CATEGORIES } from "../data/products";
import { getGoogleMapsLink } from "../utils/googleMaps";

const ADMIN_TABS = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "orders", label: "Orders" },
  { id: "sellers", label: "Sellers" },
  { id: "customers", label: "Customers" },
  { id: "settings", label: "Commission & Logs" },
];

const ORDER_STATUSES = [
  "PAID",
  "COD_PENDING",
  "PROCESSING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "REFUNDED",
  "FAILED",
];

const EMPTY_PRODUCT_FORM = {
  name: "",
  brand: "",
  seller: "MarketHub Official",
  category: "Electronics",
  price: "",
  oldPrice: "",
  stock: "15",
  variants: "Standard",
  tag: "New Arrival",
  image: "",
  description: "",
  freeDelivery: true,
};

const SEEDED_CUSTOMERS = [
  {
    id: "cust_seed_1",
    name: "Arun Kumar",
    email: "arun.demo@markethub.local",
    city: "Chennai",
    ordersCount: 4,
    totalSpent: 9420,
    isLive: false,
  },
  {
    id: "cust_seed_2",
    name: "Priya Nair",
    email: "priya.demo@markethub.local",
    city: "Coimbatore",
    ordersCount: 2,
    totalSpent: 4198,
    isLive: false,
  },
  {
    id: "cust_seed_3",
    name: "Karthik Raja",
    email: "karthik.demo@markethub.local",
    city: "Madurai",
    ordersCount: 3,
    totalSpent: 6897,
    isLive: false,
  },
];

function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function Admin({ onOpenStorefront }) {
  const {
    allProducts,
    sellers,
    commissionRate,
    auditLogs,
    addProduct,
    updateProduct,
    deleteProduct,
    updateSellerStatus,
    addSeller,
    setCommissionRate,
    addAuditLog,
    clearAuditLogs,
  } = useCatalog();
  const { orders, walletBalance, backendStatus, refundOrder, updateOrderStatus } =
    usePayment();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState("overview");
  const [productSearch, setProductSearch] = useState("");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [sellerForm, setSellerForm] = useState({
    name: "",
    email: "",
    category: "Electronics",
  });

  // Live Analytics
  const analytics = useMemo(() => {
    const validOrders = orders.filter(
      (o) => o.status !== "FAILED" && o.status !== "REFUNDED"
    );
    const grossRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const commissionRevenue = Math.round((grossRevenue * commissionRate) / 100);
    const sellerPayout = grossRevenue - commissionRevenue;
    const lowStockCount = allProducts.filter(
      (p) => p.stock > 0 && p.stock <= 5
    ).length;
    const outOfStockCount = allProducts.filter((p) => p.stock === 0).length;
    const pendingSellers = sellers.filter((s) => s.status === "PENDING").length;

    const methodTotals = { wallet: 0, upi: 0, card: 0, cod: 0 };
    validOrders.forEach((order) => {
      if (order.method in methodTotals) {
        methodTotals[order.method] += order.total;
      }
    });

    const maxMethodVal = Math.max(1, ...Object.values(methodTotals));

    return {
      grossRevenue,
      commissionRevenue,
      sellerPayout,
      validOrdersCount: validOrders.length,
      failedCount: orders.filter((o) => o.status === "FAILED").length,
      refundedCount: orders.filter((o) => o.status === "REFUNDED").length,
      lowStockCount,
      outOfStockCount,
      pendingSellers,
      methodTotals,
      maxMethodVal,
    };
  }, [orders, allProducts, sellers, commissionRate]);

  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter((p) =>
      [p.name, p.brand, p.category, p.seller]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [allProducts, productSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === "ALL") return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const customers = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== "FAILED");
    const liveCustomer =
      activeOrders.length > 0
        ? [
            {
              id: "cust_live_you",
              name: "Current Browser Shopper (You)",
              email: "local-session@markethub.local",
              city:
                activeOrders[0]?.deliveryLocation?.city ||
                activeOrders[0]?.deliveryLocation?.formattedAddress?.split(",")[0] ||
                "Not set",
              ordersCount: activeOrders.length,
              totalSpent: activeOrders
                .filter((o) => o.status !== "REFUNDED")
                .reduce((sum, o) => sum + o.total, 0),
              isLive: true,
            },
          ]
        : [];

    return [...liveCustomer, ...SEEDED_CUSTOMERS];
  }, [orders]);

  function handleAddProductSubmit(event) {
    event.preventDefault();
    if (!productForm.name.trim() || !productForm.price) {
      showToast("Product name and price are required.", "error");
      return;
    }

    const created = addProduct(productForm);
    setProductForm(EMPTY_PRODUCT_FORM);
    setShowAddProduct(false);
    showToast(`Added "${created.name}" to live storefront!`, "success");
  }

  function handleStatusChange(orderId, nextStatus) {
    updateOrderStatus(orderId, nextStatus);
    addAuditLog("ORDER_STATUS", `Order ${orderId} changed to ${nextStatus}`);
    showToast(`Order ${orderId} → ${nextStatus}`, "success");
  }

  function handleAdminRefund(order) {
    refundOrder(order.id);
    addAuditLog(
      "ORDER_REFUNDED",
      `Refunded ₹${order.total.toLocaleString("en-IN")} for order ${order.id}`
    );
    showToast(`Refunded order ${order.id}`, "info");
  }

  function handleAddSeller(event) {
    event.preventDefault();
    if (!sellerForm.name.trim() || !sellerForm.email.trim()) {
      showToast("Enter seller store name and email.", "error");
      return;
    }
    addSeller(sellerForm);
    setSellerForm({ name: "", email: "", category: "Electronics" });
    showToast("New seller added as PENDING approval.", "success");
  }

  return (
    <main className="admin-page">
      <div className="admin-header">
        <div>
          <div className="product-meta-line">
            <span className="test-mode-badge">
              ADMIN CONSOLE
            </span>
            <span
              className={`status-badge ${
                backendStatus.online ? "status-paid" : "seller-pending"
              }`}
            >
              {backendStatus.online
                ? `PHP ${backendStatus.phpVersion} • ${backendStatus.engine.toUpperCase()} Connected`
                : "Offline • localStorage Fallback"}
            </span>
          </div>
          <h1>MarketHub Admin Dashboard</h1>
          <p className="muted-label">
            Manage products, inventory, orders, sellers, customers, commission
            &amp; audit logs live. (Real JWT/RBAC auth comes in Phase 07.)
          </p>
        </div>

        <button
          type="button"
          className="secondary-btn"
          onClick={onOpenStorefront}
        >
          ← Back to Storefront
        </button>
      </div>

      <div className="admin-tabs" role="tablist">
        {ADMIN_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.id === "sellers" && analytics.pendingSellers > 0 && (
              <span className="tab-count">{analytics.pendingSellers}</span>
            )}
            {tab.id === "orders" && orders.length > 0 && (
              <span className="tab-count">{orders.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <section className="admin-section">
          <div className="kpi-grid">
            <article className="kpi-card">
              <span className="muted-label">Gross Revenue</span>
              <strong>₹{analytics.grossRevenue.toLocaleString("en-IN")}</strong>
              <small>{analytics.validOrdersCount} active orders</small>
            </article>

            <article className="kpi-card">
              <span className="muted-label">
                Platform Commission ({commissionRate}%)
              </span>
              <strong>
                ₹{analytics.commissionRevenue.toLocaleString("en-IN")}
              </strong>
              <small>
                Seller payout: ₹{analytics.sellerPayout.toLocaleString("en-IN")}
              </small>
            </article>

            <article className="kpi-card">
              <span className="muted-label">Catalog Products</span>
              <strong>{allProducts.length}</strong>
              <small>
                {analytics.lowStockCount} low stock •{" "}
                {analytics.outOfStockCount} out
              </small>
            </article>

            <article className="kpi-card">
              <span className="muted-label">Pending Seller Approvals</span>
              <strong>{analytics.pendingSellers}</strong>
              <small>{sellers.length} total sellers</small>
            </article>
          </div>

          <div className="admin-overview-grid">
            <div className="admin-panel">
              <h3>Revenue by Payment Method</h3>
              <div className="bar-chart">
                {[
                  { key: "wallet", label: "Test Wallet" },
                  { key: "upi", label: "UPI" },
                  { key: "card", label: "Card" },
                  { key: "cod", label: "COD" },
                ].map((entry) => {
                  const amount = analytics.methodTotals[entry.key] || 0;
                  const pct = Math.round((amount / analytics.maxMethodVal) * 100);
                  return (
                    <div className="bar-row" key={entry.key}>
                      <span className="bar-label">{entry.label}</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${Math.max(amount > 0 ? 4 : 0, pct)}%` }}
                        />
                      </div>
                      <strong className="bar-value">
                        ₹{amount.toLocaleString("en-IN")}
                      </strong>
                    </div>
                  );
                })}
              </div>
              <p className="helper-text">
                Test Wallet balance currently available: ₹
                {walletBalance.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="admin-panel">
              <h3>Recent Activity</h3>
              {auditLogs.length === 0 ? (
                <p className="muted-label">
                  No admin actions yet. Try adding a product, approving a
                  seller, or updating an order status.
                </p>
              ) : (
                <ul className="mini-log-list">
                  {auditLogs.slice(0, 6).map((log) => (
                    <li key={log.id}>
                      <span className="log-action">{log.action}</span>
                      <span>{log.detail}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* PRODUCTS TAB */}
      {activeTab === "products" && (
        <section className="admin-section">
          <div className="toolbar-row">
            <input
              type="text"
              className="field-input admin-search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products, brand, category, seller..."
            />
            <button
              type="button"
              className="gps-detect-btn"
              onClick={() => setShowAddProduct((prev) => !prev)}
            >
              {showAddProduct ? "Close Form" : "+ Add New Product"}
            </button>
          </div>

          {showAddProduct && (
            <form className="admin-panel add-product-form" onSubmit={handleAddProductSubmit}>
              <h3>Add New Storefront Product</h3>
              <div className="admin-form-grid">
                <div>
                  <label className="field-label" htmlFor="adm-p-name">
                    Product Name *
                  </label>
                  <input
                    id="adm-p-name"
                    type="text"
                    className="field-input"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Wireless Earbuds Pro"
                    required
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-brand">
                    Brand
                  </label>
                  <input
                    id="adm-p-brand"
                    type="text"
                    className="field-input"
                    value={productForm.brand}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, brand: e.target.value }))
                    }
                    placeholder="AudioMax"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-seller">
                    Seller
                  </label>
                  <input
                    id="adm-p-seller"
                    type="text"
                    className="field-input"
                    value={productForm.seller}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, seller: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-cat">
                    Category
                  </label>
                  <select
                    id="adm-p-cat"
                    className="field-input"
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-price">
                    Selling Price (₹) *
                  </label>
                  <input
                    id="adm-p-price"
                    type="number"
                    min="1"
                    className="field-input"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="1499"
                    required
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-mrp">
                    MRP / Old Price (₹)
                  </label>
                  <input
                    id="adm-p-mrp"
                    type="number"
                    min="1"
                    className="field-input"
                    value={productForm.oldPrice}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        oldPrice: e.target.value,
                      }))
                    }
                    placeholder="2499"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-stock">
                    Stock Quantity
                  </label>
                  <input
                    id="adm-p-stock"
                    type="number"
                    min="0"
                    className="field-input"
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, stock: e.target.value }))
                    }
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-variants">
                    Variants (comma-separated)
                  </label>
                  <input
                    id="adm-p-variants"
                    type="text"
                    className="field-input"
                    value={productForm.variants}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        variants: e.target.value,
                      }))
                    }
                    placeholder="Black, White, Blue"
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-image">
                    Image URL (optional)
                  </label>
                  <input
                    id="adm-p-image"
                    type="url"
                    className="field-input"
                    value={productForm.image}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="adm-p-tag">
                    Badge Tag
                  </label>
                  <input
                    id="adm-p-tag"
                    type="text"
                    className="field-input"
                    value={productForm.tag}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, tag: e.target.value }))
                    }
                    placeholder="New Arrival"
                  />
                </div>
              </div>

              <label className="field-label" htmlFor="adm-p-desc">
                Description
              </label>
              <input
                id="adm-p-desc"
                type="text"
                className="field-input"
                value={productForm.description}
                onChange={(e) =>
                  setProductForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Short product description..."
              />

              <div className="toolbar-row form-submit-row">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={productForm.freeDelivery}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        freeDelivery: e.target.checked,
                      }))
                    }
                  />
                  Free Delivery Eligible
                </label>

                <button type="submit" className="gps-detect-btn">
                  Publish Product
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Seller</th>
                  <th>Price (₹)</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAdminProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="table-product-cell">
                        <img src={product.image} alt={product.name} />
                        <div>
                          <strong>{product.name}</strong>
                          <small className="muted-label">
                            {product.isCustom ? "Admin Added" : `#${product.id}`}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{product.category}</td>
                    <td>{product.seller}</td>
                    <td>₹{product.price.toLocaleString("en-IN")}</td>
                    <td>
                      <div className="inline-stock-controls">
                        <button
                          type="button"
                          className="chip-btn"
                          onClick={() =>
                            updateProduct(product.id, {
                              stock: Math.max(0, (product.stock ?? 0) - 1),
                            })
                          }
                        >
                          -
                        </button>
                        <span
                          className={
                            product.stock === 0
                              ? "stock-out"
                              : product.stock <= 5
                              ? "stock-low"
                              : ""
                          }
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          className="chip-btn"
                          onClick={() =>
                            updateProduct(product.id, {
                              stock: (product.stock ?? 0) + 5,
                            })
                          }
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          product.approved !== false
                            ? "status-paid"
                            : "status-failed"
                        }`}
                      >
                        {product.approved !== false ? "VISIBLE" : "HIDDEN"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="chip-btn"
                          onClick={() =>
                            updateProduct(product.id, {
                              approved: product.approved === false,
                            })
                          }
                        >
                          {product.approved !== false ? "Hide" : "Approve"}
                        </button>
                        <button
                          type="button"
                          className="chip-btn danger-chip"
                          onClick={() => {
                            deleteProduct(product.id, product.name);
                            showToast(`Removed "${product.name}"`, "info");
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ORDERS TAB */}
      {activeTab === "orders" && (
        <section className="admin-section">
          <div className="toolbar-row">
            <span className="order-meta">
              Showing <strong>{filteredOrders.length}</strong> of{" "}
              <strong>{orders.length}</strong> orders
            </span>

            <select
              className="sort-select"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="empty-cart">
              <h2>No orders match this filter</h2>
              <p>Place a test order from the Cart to manage it here.</p>
            </div>
          ) : (
            <div className="orders-list">
              {filteredOrders.map((order) => (
                <article className="order-card" key={order.id}>
                  <div className="order-card-top">
                    <div>
                      <h3>{order.id}</h3>
                      <p className="order-meta">
                        Txn: <code>{order.transactionId}</code> •{" "}
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>

                    <div className="table-actions">
                      <select
                        className="sort-select"
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        aria-label={`Change status for ${order.id}`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      {[
                        "PAID",
                        "PROCESSING",
                        "SHIPPED",
                        "OUT_FOR_DELIVERY",
                        "DELIVERED",
                      ].includes(order.status) && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => handleAdminRefund(order)}
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="order-meta order-address-line">
                    Items:{" "}
                    {order.items
                      .map(
                        (i) =>
                          `${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.quantity}`
                      )
                      .join(", ")}
                  </p>

                  <p className="order-meta">
                    Method: <strong>{order.paymentLabel}</strong>
                    {order.couponCode && (
                      <>
                        {" "}
                        • Coupon: <strong>{order.couponCode}</strong> (-₹
                        {(order.discount || 0).toLocaleString("en-IN")})
                      </>
                    )}{" "}
                    • Total: <strong>₹{order.total.toLocaleString("en-IN")}</strong>
                    {order.deliveryLocation && (
                      <>
                        {" "}
                        •{" "}
                        <a
                          href={getGoogleMapsLink(
                            order.deliveryLocation.lat,
                            order.deliveryLocation.lng
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="maps-link"
                        >
                          Delivery Pin ↗
                        </a>
                      </>
                    )}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SELLERS TAB */}
      {activeTab === "sellers" && (
        <section className="admin-section">
          <form className="admin-panel seller-add-row" onSubmit={handleAddSeller}>
            <input
              type="text"
              className="field-input"
              value={sellerForm.name}
              onChange={(e) =>
                setSellerForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="New seller store name"
            />
            <input
              type="email"
              className="field-input"
              value={sellerForm.email}
              onChange={(e) =>
                setSellerForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="seller@store.com"
            />
            <input
              type="text"
              className="field-input"
              value={sellerForm.category}
              onChange={(e) =>
                setSellerForm((prev) => ({ ...prev, category: e.target.value }))
              }
              placeholder="Category"
            />
            <button type="submit" className="gps-detect-btn">
              + Add Seller
            </button>
          </form>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Seller Store</th>
                  <th>Email</th>
                  <th>Category</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sellers.map((seller) => (
                  <tr key={seller.id}>
                    <td>
                      <strong>{seller.name}</strong>
                      <div className="muted-label">Joined {seller.joinedAt}</div>
                    </td>
                    <td>{seller.email}</td>
                    <td>{seller.category}</td>
                    <td>
                      <span className="rating">★ {seller.rating}</span>
                    </td>
                    <td>
                      <span
                        className={`status-badge seller-${seller.status.toLowerCase()}`}
                      >
                        {seller.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {seller.status !== "APPROVED" && (
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => {
                              updateSellerStatus(seller.id, "APPROVED");
                              showToast(`Approved ${seller.name}`, "success");
                            }}
                          >
                            Approve
                          </button>
                        )}
                        {seller.status !== "SUSPENDED" && (
                          <button
                            type="button"
                            className="chip-btn danger-chip"
                            onClick={() => {
                              updateSellerStatus(seller.id, "SUSPENDED");
                              showToast(`Suspended ${seller.name}`, "info");
                            }}
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CUSTOMERS TAB */}
      {activeTab === "customers" && (
        <section className="admin-section">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>City</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.name}</strong>
                      {customer.isLive && (
                        <span className="mini-badge free live-tag">LIVE</span>
                      )}
                    </td>
                    <td>{customer.email}</td>
                    <td>{customer.city}</td>
                    <td>{customer.ordersCount}</td>
                    <td>₹{customer.totalSpent.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SETTINGS & AUDIT LOGS TAB */}
      {activeTab === "settings" && (
        <section className="admin-section admin-overview-grid">
          <div className="admin-panel">
            <h3>Platform Commission Settings</h3>
            <p className="muted-label">
              Percentage deducted from multi-vendor gross sales as MarketHub
              commission.
            </p>
            <div className="commission-control">
              <input
                type="range"
                min="0"
                max="40"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
              />
              <strong>{commissionRate}%</strong>
            </div>
            <p className="helper-text">
              On ₹{analytics.grossRevenue.toLocaleString("en-IN")} gross sales:
              Admin earns{" "}
              <strong>
                ₹{analytics.commissionRevenue.toLocaleString("en-IN")}
              </strong>{" "}
              and sellers receive{" "}
              <strong>₹{analytics.sellerPayout.toLocaleString("en-IN")}</strong>.
            </p>
          </div>

          <div className="admin-panel">
            <div className="summary-row">
              <h3>Audit Logs ({auditLogs.length})</h3>
              {auditLogs.length > 0 && (
                <button
                  type="button"
                  className="chip-btn"
                  onClick={clearAuditLogs}
                >
                  Clear Logs
                </button>
              )}
            </div>

            {auditLogs.length === 0 ? (
              <p className="muted-label">No admin events logged yet.</p>
            ) : (
              <ul className="mini-log-list full-log-list">
                {auditLogs.map((log) => (
                  <li key={log.id}>
                    <span className="log-action">{log.action}</span>
                    <span>{log.detail}</span>
                    <small className="muted-label">
                      {formatDateTime(log.timestamp)}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

export default Admin;
