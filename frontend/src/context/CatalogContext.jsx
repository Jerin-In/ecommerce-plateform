import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest } from "../utils/api";
import {
  generateMoreProducts,
  getInitialProducts,
} from "../data/products";

const CUSTOM_PRODUCTS_KEY = "markethub_admin_custom_products";
const PRODUCT_OVERRIDES_KEY = "markethub_admin_product_overrides";
const SELLERS_KEY = "markethub_admin_sellers";
const COMMISSION_KEY = "markethub_admin_commission_rate";
const AUDIT_LOGS_KEY = "markethub_admin_audit_logs";

const INITIAL_SELLERS = [
  {
    id: "sel_1",
    name: "TechZone India",
    email: "ops@techzone.example",
    category: "Electronics",
    rating: 4.8,
    status: "APPROVED",
    joinedAt: "2026-08-12",
  },
  {
    id: "sel_2",
    name: "GadgetHub Official",
    email: "hello@gadgethub.example",
    category: "Electronics",
    rating: 4.6,
    status: "APPROVED",
    joinedAt: "2026-09-03",
  },
  {
    id: "sel_3",
    name: "FitWear Store",
    email: "support@fitwear.example",
    category: "Fashion & Sports",
    rating: 4.5,
    status: "APPROVED",
    joinedAt: "2026-09-21",
  },
  {
    id: "sel_4",
    name: "AuraHome Direct",
    email: "care@aurahome.example",
    category: "Home",
    rating: 4.4,
    status: "APPROVED",
    joinedAt: "2026-10-05",
  },
  {
    id: "sel_5",
    name: "PureCare Essentials",
    email: "team@purecare.example",
    category: "Beauty",
    rating: 4.6,
    status: "PENDING",
    joinedAt: "2026-12-18",
  },
  {
    id: "sel_6",
    name: "SpiceTrail Organics",
    email: "sales@spicetrail.example",
    category: "Groceries",
    rating: 4.3,
    status: "PENDING",
    joinedAt: "2026-12-22",
  },
];

const CatalogContext = createContext();

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CatalogProvider({ children }) {
  const [baseLoadedProducts, setBaseLoadedProducts] = useState(() =>
    getInitialProducts(24)
  );
  const [customProducts, setCustomProducts] = useState(() => {
    const saved = readJson(CUSTOM_PRODUCTS_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [productOverrides, setProductOverrides] = useState(() => {
    const saved = readJson(PRODUCT_OVERRIDES_KEY, {});
    return saved && typeof saved === "object" ? saved : {};
  });
  const [sellers, setSellers] = useState(() => {
    const saved = readJson(SELLERS_KEY, INITIAL_SELLERS);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_SELLERS;
  });
  const [commissionRate, setCommissionRateState] = useState(() => {
    const saved = readJson(COMMISSION_KEY, 10);
    return typeof saved === "number" && saved >= 0 && saved <= 50 ? saved : 10;
  });
  const [auditLogs, setAuditLogs] = useState(() => {
    const saved = readJson(AUDIT_LOGS_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(customProducts));
    } catch {
      // Ignore storage errors
    }
  }, [customProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PRODUCT_OVERRIDES_KEY,
        JSON.stringify(productOverrides)
      );
    } catch {
      // Ignore storage errors
    }
  }, [productOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(SELLERS_KEY, JSON.stringify(sellers));
    } catch {
      // Ignore storage errors
    }
  }, [sellers]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMISSION_KEY, JSON.stringify(commissionRate));
    } catch {
      // Ignore storage errors
    }
  }, [commissionRate]);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(auditLogs));
    } catch {
      // Ignore storage errors
    }
  }, [auditLogs]);

  // Hydrate admin products, sellers, settings & audit logs from PHP API
  useEffect(() => {
    let active = true;

    Promise.all([
      apiRequest("/products?includeHidden=1"),
      apiRequest("/sellers"),
      apiRequest("/settings"),
      apiRequest("/audit-logs"),
    ]).then(([productsRes, sellersRes, settingsRes, logsRes]) => {
      if (!active) return;

      if (productsRes.ok && Array.isArray(productsRes.data?.products)) {
        const dbProducts = productsRes.data.products;
        const dbCustom = dbProducts.filter((p) => p.isCustom);
        setCustomProducts(dbCustom);

        const overrides = {};
        dbProducts.forEach((p) => {
          overrides[p.id] = {
            stock: p.stock,
            price: p.price,
            oldPrice: p.oldPrice,
            approved: p.approved,
          };
        });
        setProductOverrides((prev) => ({ ...prev, ...overrides }));
      }

      if (sellersRes.ok && Array.isArray(sellersRes.data?.sellers)) {
        setSellers(sellersRes.data.sellers);
      }

      if (settingsRes.ok && typeof settingsRes.data?.commissionRate === "number") {
        setCommissionRateState(settingsRes.data.commissionRate);
      }

      if (logsRes.ok && Array.isArray(logsRes.data?.logs)) {
        setAuditLogs(logsRes.data.logs);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const addAuditLog = useCallback((action, detail) => {
    const entry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action,
      detail,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
  }, []);

  const refreshAuditLogs = useCallback(() => {
    apiRequest("/audit-logs").then((res) => {
      if (res.ok && Array.isArray(res.data?.logs)) {
        setAuditLogs(res.data.logs);
      }
    });
  }, []);

  const loadMoreCatalog = useCallback((batchSize = 16) => {
    setBaseLoadedProducts((prev) => [
      ...prev,
      ...generateMoreProducts(prev.length, batchSize),
    ]);
  }, []);

  const allProducts = useMemo(() => {
    return [...customProducts, ...baseLoadedProducts]
      .map((product) => {
        const override = productOverrides[product.id];
        if (!override) return { ...product, approved: true };
        return {
          ...product,
          ...override,
          approved: override.approved !== undefined ? override.approved : true,
        };
      })
      .filter((product) => !product.deleted);
  }, [customProducts, baseLoadedProducts, productOverrides]);

  const storefrontProducts = useMemo(
    () => allProducts.filter((product) => product.approved !== false),
    [allProducts]
  );

  function addProduct(input) {
    const tempId = `adm_${Date.now()}`;
    const price = Math.max(1, Number(input.price) || 499);
    const oldPrice = Math.max(price, Number(input.oldPrice) || price);
    const variants = (input.variants || "")
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

    const product = {
      id: tempId,
      name: input.name.trim(),
      brand: input.brand?.trim() || "MarketHub",
      seller: input.seller?.trim() || "MarketHub Official",
      category: input.category || "Electronics",
      price,
      oldPrice,
      stock: Math.max(0, Number(input.stock) || 0),
      rating: 4.5,
      reviewCount: 0,
      tag: input.tag?.trim() || "New Arrival",
      freeDelivery: Boolean(input.freeDelivery),
      variants: variants.length > 0 ? variants : ["Standard"],
      image:
        input.image?.trim() ||
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
      description:
        input.description?.trim() ||
        `${input.name.trim()} added from the MarketHub Admin Console.`,
      highlights: [
        "Saved via MarketHub PHP Backend API",
        `Sold by ${input.seller?.trim() || "MarketHub Official"}`,
        "7-day easy replacement policy",
      ],
      isCustom: true,
      approved: true,
    };

    setCustomProducts((prev) => [product, ...prev]);
    addAuditLog("PRODUCT_ADDED", `Added "${product.name}" (₹${product.price})`);

    apiRequest("/products", {
      method: "POST",
      body: JSON.stringify(input),
    }).then((res) => {
      if (res.ok && res.data?.product) {
        setCustomProducts((prev) =>
          prev.map((item) => (item.id === tempId ? res.data.product : item))
        );
        refreshAuditLogs();
      }
    });

    return product;
  }

  function updateProduct(productId, patch) {
    const existing = allProducts.find((p) => p.id === productId);
    setProductOverrides((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        ...patch,
      },
    }));
    addAuditLog(
      "PRODUCT_UPDATED",
      `Updated product #${productId}: ${Object.keys(patch).join(", ")}`
    );

    apiRequest(`/products/${encodeURIComponent(productId)}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...patch,
        name: existing?.name,
        brand: existing?.brand,
        seller: existing?.seller,
        category: existing?.category,
        price: patch.price ?? existing?.price,
        oldPrice: patch.oldPrice ?? existing?.oldPrice,
        image: existing?.image,
      }),
    }).then((res) => {
      if (res.ok) refreshAuditLogs();
    });
  }

  function deleteProduct(productId, name = "") {
    if (String(productId).startsWith("adm_")) {
      setCustomProducts((prev) => prev.filter((p) => p.id !== productId));
    } else {
      setProductOverrides((prev) => ({
        ...prev,
        [productId]: {
          ...(prev[productId] || {}),
          deleted: true,
        },
      }));
    }
    addAuditLog("PRODUCT_DELETED", `Removed "${name || productId}" from catalog`);

    apiRequest(`/products/${encodeURIComponent(productId)}`, {
      method: "DELETE",
    }).then((res) => {
      if (res.ok) refreshAuditLogs();
    });
  }

  function updateSellerStatus(sellerId, status) {
    const seller = sellers.find((s) => s.id === sellerId);
    setSellers((prev) =>
      prev.map((s) => (s.id === sellerId ? { ...s, status } : s))
    );
    addAuditLog(
      "SELLER_STATUS",
      `Changed seller "${seller?.name || sellerId}" status to ${status}`
    );

    apiRequest(`/sellers/${encodeURIComponent(sellerId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }).then((res) => {
      if (res.ok) refreshAuditLogs();
    });
  }

  function addSeller({ name, email, category }) {
    const tempId = `sel_${Date.now()}`;
    const newSeller = {
      id: tempId,
      name: name.trim(),
      email: email.trim(),
      category: category?.trim() || "General",
      rating: 4.5,
      status: "PENDING",
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setSellers((prev) => [newSeller, ...prev]);
    addAuditLog("SELLER_ADDED", `Onboarded seller "${newSeller.name}" (PENDING)`);

    apiRequest("/sellers", {
      method: "POST",
      body: JSON.stringify({ name, email, category }),
    }).then((res) => {
      if (res.ok && res.data?.seller) {
        setSellers((prev) =>
          prev.map((s) => (s.id === tempId ? res.data.seller : s))
        );
        refreshAuditLogs();
      }
    });
  }

  function setCommissionRate(rate) {
    const clamped = Math.min(50, Math.max(0, Number(rate) || 0));
    setCommissionRateState(clamped);
    addAuditLog(
      "COMMISSION_UPDATED",
      `Updated platform commission rate to ${clamped}%`
    );

    apiRequest("/settings", {
      method: "PATCH",
      body: JSON.stringify({ commissionRate: clamped }),
    }).then((res) => {
      if (res.ok) refreshAuditLogs();
    });
  }

  function clearAuditLogs() {
    setAuditLogs([]);
    apiRequest("/audit-logs", { method: "DELETE" });
  }

  return (
    <CatalogContext.Provider
      value={{
        allProducts,
        storefrontProducts,
        customProductsCount: customProducts.length,
        loadedCount: baseLoadedProducts.length,
        sellers,
        commissionRate,
        auditLogs,
        loadMoreCatalog,
        addProduct,
        updateProduct,
        deleteProduct,
        updateSellerStatus,
        addSeller,
        setCommissionRate,
        addAuditLog,
        clearAuditLogs,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used within a CatalogProvider");
  }
  return context;
}
