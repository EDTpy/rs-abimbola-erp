"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";

function apiCall(path: string, token: string, options?: any) {
  return fetch(`${API}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options?.headers },
  }).then(r => r.json());
} 

// ── Sub-components ────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color }: any) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #E2EBE6",
        borderRadius: 12,
        padding: "20px 22px",
        borderLeft: `4px solid ${color}`,
      }}
    >
      <p
        style={{
          fontSize: 12,
          color: "#6B7280",
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          margin: "0 0 8px",
        }}
      >
        {label}
      </p>
      <p
        style={{
          fontSize: 28,
          fontWeight: 800,
          color: "#111827",
          margin: "0 0 2px",
        }}
      >
        {value}
      </p>
      {sub && (
        <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>{sub}</p>
      )}
    </div>
  );
}

function StockBar({ qty, min }: { qty: number; min: number }) {
  const pct =
    min === 0 ? 100 : Math.min(100, Math.round((qty / (min * 2)) * 100));
  const color = qty === 0 ? "#EF4444" : qty < min ? "#F59E0B" : "#10B981";
  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          background: "#F3F4F6",
          borderRadius: 4,
          height: 6,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            background: color,
            height: "100%",
            borderRadius: 4,
            transition: "width 0.3s",
          }}
        />
      </div>
    </div>
  );
}

function Badge({ text, color, bg }: any) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color,
        background: bg,
        padding: "2px 10px",
        borderRadius: 20,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
}

function Modal({ title, onClose, children }: any) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          padding: 28,
          width: "100%",
          maxWidth: 480,
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: 20,
              cursor: "pointer",
              color: "#6B7280",
            }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function InventoryPage() {
  const { user, accessToken, logout } = useAuthStore();
  const router = useRouter();

  const [tab, setTab] = useState<"products" | "movements" | "stats">(
    "products",
  );
  const [products, setProducts] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [lowFilter, setLowFilter] = useState(false);

  // Movement modal state
  const [movModal, setMovModal] = useState(false);
  const [movProduct, setMovProduct] = useState<any>(null);
  const [movType, setMovType] = useState("GOODS_RECEIVED");
  const [movQty, setMovQty] = useState("");
  const [movRef, setMovRef] = useState("");
  const [movNotes, setMovNotes] = useState("");
  const [movLoading, setMovLoading] = useState(false);
  const [movMsg, setMovMsg] = useState("");

  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (user.role !== "ADMIN" && user.role !== "WAREHOUSE") {
      router.push("/login");
      return;
    }
    loadData();
  }, [hydrated, user]);

  useEffect(() => {
    if (!accessToken) return;
    loadProducts();
  }, [search, catFilter, lowFilter]);

  async function loadData() {
    setLoading(true);
    try {
      const [s, c, m] = await Promise.all([
        apiCall("/inventory/stats", accessToken!),
        apiCall("/inventory/categories", accessToken!),
        apiCall("/inventory/movements", accessToken!),
      ]);
      setStats(s);
      setCategories(c);
      setMovements(m.data || []);
      await loadProducts();
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.set("search", search);
    if (catFilter) params.set("categoryId", catFilter);
    if (lowFilter) params.set("lowStock", "true");
    const res = await apiCall(`/inventory/products?${params}`, accessToken!);
    setProducts(res.data || []);
  }

  async function handleMovement(e: React.FormEvent) {
    e.preventDefault();
    setMovLoading(true);
    setMovMsg("");
    try {
      const res = await apiCall("/inventory/movements", accessToken!, {
        method: "POST",
        body: JSON.stringify({
          productId: movProduct.id,
          type: movType,
          quantity: Number(movQty),
          reference: movRef,
          notes: movNotes,
        }),
      });
      if (res.newQty !== undefined) {
        setMovMsg(
          `✅ Done! Stock updated: ${res.previousQty} → ${res.newQty} ${movProduct.unit}`,
        );
        loadData();
        setTimeout(() => {
          setMovModal(false);
          setMovMsg("");
          setMovQty("");
          setMovRef("");
          setMovNotes("");
        }, 2000);
      } else {
        setMovMsg(`❌ ${res.message || "Error occurred"}`);
      }
    } catch {
      setMovMsg("❌ Network error");
    } finally {
      setMovLoading(false);
    }
  }

  function openMovModal(product: any, type = "GOODS_RECEIVED") {
    setMovProduct(product);
    setMovType(type);
    setMovQty("");
    setMovRef("");
    setMovNotes("");
    setMovMsg("");
    setMovModal(true);
  }

  function stockStatus(p: any) {
    if (p.qtyInStock === 0)
      return { label: "Out of Stock", color: "#B91C1C", bg: "#FEE2E2" };
    if (p.qtyInStock < p.minStockLevel)
      return { label: "Low Stock", color: "#92400E", bg: "#FEF3C7" };
    if (p.qtyInStock < p.minStockLevel * 1.5)
      return { label: "Adequate", color: "#1D4ED8", bg: "#EFF6FF" };
    return { label: "In Stock", color: "#065F46", bg: "#ECFDF5" };
  }

  function formatNaira(n: number) {
    return "₦" + Number(n).toLocaleString("en-NG");
  }

  if (!user) return null;

  const sidebarLinks = [
    { label: "Dashboard", path: "/admin/dashboard", icon: "⊞" },
    { label: "Inventory", path: "/admin/inventory", icon: "📦", active: true },
    { label: "Orders", path: "/admin/orders", icon: "🧾" },
    { label: "Fleet", path: "/admin/fleet", icon: "🚛" },
    { label: "Staff", path: "/admin/staff", icon: "👥" },
    { label: "Reports", path: "/admin/reports", icon: "📊" },
  ];

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily: "'DM Sans',sans-serif",
        background: "#F3F7F4",
      }}
    >
      <style>
        {
          "@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap)"
        }
      </style>

      {/* Sidebar */}
      <div
        style={{
          width: 220,
          background: "#0F2318",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          position: "fixed",
          top: 0,
          left: 0,
          height: "100vh",
          zIndex: 10,
        }}
      >
        <div
          style={{
            padding: "20px 16px 16px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                background: "#1B4D35",
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
              }}
            >
              🏢
            </div>
            <div>
              <p
                style={{
                  color: "#f0fdf4",
                  fontSize: 13,
                  fontWeight: 800,
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                RS Abimbola
              </p>
              <p
                style={{
                  color: "rgba(255,255,255,0.4)",
                  fontSize: 10,
                  margin: 0,
                }}
              >
                Enterprise ERP
              </p>
            </div>
          </div>
        </div>
        <nav style={{ flex: 1, padding: "12px 8px" }}>
          {sidebarLinks.map((l) => (
            <div
              key={l.label}
              onClick={() => router.push(l.path)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 12px",
                borderRadius: 8,
                marginBottom: 2,
                cursor: "pointer",
                background: l.active ? "rgba(255,255,255,0.12)" : "transparent",
                color: l.active ? "#86efac" : "rgba(255,255,255,0.6)",
                fontWeight: l.active ? 700 : 400,
                fontSize: 14,
              }}
            >
              <span>{l.icon}</span>
              <span>{l.label}</span>
            </div>
          ))}
        </nav>
        <div
          style={{
            padding: "12px 16px",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <p
            style={{
              color: "rgba(255,255,255,0.7)",
              fontSize: 13,
              fontWeight: 600,
              margin: "0 0 2px",
            }}
          >
            {user.name}
          </p>
          <p
            style={{
              color: "rgba(255,255,255,0.3)",
              fontSize: 11,
              margin: "0 0 10px",
            }}
          >
            {user.role}
          </p>
          <button
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            style={{
              width: "100%",
              padding: "7px",
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 7,
              color: "rgba(255,255,255,0.6)",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Main */}
      <div
        style={{
          marginLeft: 220,
          flex: 1,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "#fff",
            borderBottom: "1px solid #E2EBE6",
            padding: "0 28px",
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 5,
          }}
        >
          <div>
            <h1
              style={{
                fontSize: 18,
                fontWeight: 800,
                margin: 0,
                color: "#111827",
              }}
            >
              Inventory Management
            </h1>
            <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
              WAMCO & Unilever product catalog
            </p>
          </div>
          <button
            onClick={() => openMovModal(null, "GOODS_RECEIVED")}
            style={{
              background: "#1B4D35",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "8px 16px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            + Goods Received
          </button>
        </div>

        <div style={{ padding: 24 }}>
          {/* Stats row */}
          {stats && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4,1fr)",
                gap: 14,
                marginBottom: 24,
              }}
            >
              <StatCard
                label="Total Products"
                value={stats.totalProducts}
                sub="Active SKUs"
                color="#1B4D35"
              />
              <StatCard
                label="Low Stock Alerts"
                value={stats.lowStockCount}
                sub="Need reordering"
                color="#F59E0B"
              />
              <StatCard
                label="Out of Stock"
                value={stats.outOfStockCount}
                sub="Immediate action needed"
                color="#EF4444"
              />
              <StatCard
                label="Total Stock Value"
                value={formatNaira(stats.totalStockValue)}
                sub="At cost price"
                color="#1D4ED8"
              />
            </div>
          )}

          {/* Low stock banner */}
          {stats?.lowStockCount > 0 && (
            <div
              style={{
                background: "#FEF3C7",
                border: "1px solid #FCD34D",
                borderRadius: 10,
                padding: "12px 16px",
                marginBottom: 20,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <span style={{ fontSize: 18 }}>⚠️</span>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    fontWeight: 700,
                    color: "#92400E",
                    margin: "0 0 2px",
                    fontSize: 14,
                  }}
                >
                  {stats.lowStockCount} products are below minimum stock level
                </p>
                <p style={{ color: "#92400E", fontSize: 12, margin: 0 }}>
                  {stats.lowStockItems
                    ?.slice(0, 3)
                    .map((p: any) => p.name)
                    .join(", ")}
                  {stats.lowStockCount > 3
                    ? ` and ${stats.lowStockCount - 3} more`
                    : ""}
                </p>
              </div>
              <button
                onClick={() => setLowFilter(true)}
                style={{
                  background: "#D97706",
                  color: "#fff",
                  border: "none",
                  borderRadius: 7,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                View All
              </button>
            </div>
          )}

          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: 4,
              marginBottom: 18,
              background: "#fff",
              padding: 4,
              borderRadius: 10,
              border: "1px solid #E2EBE6",
              width: "fit-content",
            }}
          >
            {(["products", "movements", "stats"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  padding: "7px 18px",
                  borderRadius: 7,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: tab === t ? "#1B4D35" : "transparent",
                  color: tab === t ? "#fff" : "#6B7280",
                  textTransform: "capitalize",
                }}
              >
                {t === "movements"
                  ? "Stock Log"
                  : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {/* PRODUCTS TAB */}
          {tab === "products" && (
            <>
              {/* Filters */}
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  marginBottom: 16,
                  flexWrap: "wrap",
                }}
              >
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="🔍  Search by name, SKU or barcode…"
                  style={{
                    flex: 1,
                    minWidth: 220,
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    background: "#fff",
                    fontFamily: "inherit",
                  }}
                />
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  style={{
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    background: "#fff",
                    fontFamily: "inherit",
                    minWidth: 160,
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setLowFilter(!lowFilter)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "1px solid",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    background: lowFilter ? "#FEF3C7" : "#fff",
                    color: lowFilter ? "#92400E" : "#6B7280",
                    borderColor: lowFilter ? "#FCD34D" : "#E2EBE6",
                  }}
                >
                  {lowFilter ? "⚠️ Low Stock" : "Low Stock"}
                </button>
                {(search || catFilter || lowFilter) && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setCatFilter("");
                      setLowFilter(false);
                    }}
                    style={{
                      padding: "9px 14px",
                      borderRadius: 8,
                      border: "1px solid #E2EBE6",
                      fontSize: 13,
                      cursor: "pointer",
                      background: "#fff",
                      color: "#6B7280",
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Products table */}
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 12,
                  overflow: "hidden",
                }}
              >
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: 13,
                    }}
                  >
                    <thead>
                      <tr style={{ background: "#F3F7F4" }}>
                        {[
                          "Product",
                          "SKU",
                          "Category",
                          "Unit Price",
                          "Stock Level",
                          "Status",
                          "Actions",
                        ].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: "11px 14px",
                              textAlign: "left",
                              fontSize: 11,
                              fontWeight: 700,
                              color: "#6B7280",
                              textTransform: "uppercase",
                              letterSpacing: "0.06em",
                              borderBottom: "2px solid #E2EBE6",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{
                              padding: 40,
                              textAlign: "center",
                              color: "#6B7280",
                            }}
                          >
                            Loading products…
                          </td>
                        </tr>
                      ) : products.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            style={{
                              padding: 40,
                              textAlign: "center",
                              color: "#6B7280",
                            }}
                          >
                            No products found
                          </td>
                        </tr>
                      ) : (
                        products.map((p: any) => {
                          const s = stockStatus(p);
                          return (
                            <tr
                              key={p.id}
                              style={{ borderBottom: "1px solid #F3F4F6" }}
                            >
                              <td style={{ padding: "12px 14px" }}>
                                <p
                                  style={{
                                    fontWeight: 700,
                                    margin: "0 0 2px",
                                    color: "#111827",
                                  }}
                                >
                                  {p.name}
                                </p>
                                <p
                                  style={{
                                    fontSize: 11,
                                    color: "#9CA3AF",
                                    margin: 0,
                                    fontFamily: "monospace",
                                  }}
                                >
                                  {p.warehouseLocation}
                                </p>
                              </td>
                              <td
                                style={{
                                  padding: "12px 14px",
                                  fontFamily: "monospace",
                                  fontSize: 12,
                                  color: "#374151",
                                }}
                              >
                                {p.sku}
                              </td>
                              <td
                                style={{
                                  padding: "12px 14px",
                                  color: "#6B7280",
                                }}
                              >
                                {p.category?.name}
                              </td>
                              <td
                                style={{
                                  padding: "12px 14px",
                                  fontWeight: 700,
                                  color: "#111827",
                                }}
                              >
                                {formatNaira(p.unitPrice)}
                              </td>
                              <td
                                style={{ padding: "12px 14px", minWidth: 140 }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 700,
                                      color: "#111827",
                                      minWidth: 40,
                                    }}
                                  >
                                    {p.qtyInStock.toLocaleString()}
                                  </span>
                                  <div style={{ flex: 1 }}>
                                    <StockBar
                                      qty={p.qtyInStock}
                                      min={p.minStockLevel}
                                    />
                                  </div>
                                  <span
                                    style={{ fontSize: 11, color: "#9CA3AF" }}
                                  >
                                    /{p.minStockLevel.toLocaleString()}
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <Badge
                                  text={s.label}
                                  color={s.color}
                                  bg={s.bg}
                                />
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ display: "flex", gap: 6 }}>
                                  <button
                                    onClick={() =>
                                      openMovModal(p, "GOODS_RECEIVED")
                                    }
                                    style={{
                                      padding: "5px 10px",
                                      background: "#EAF3ED",
                                      color: "#1B4D35",
                                      border: "none",
                                      borderRadius: 6,
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    + Receive
                                  </button>
                                  <button
                                    onClick={() => openMovModal(p, "STOCK_OUT")}
                                    style={{
                                      padding: "5px 10px",
                                      background: "#FEF3C7",
                                      color: "#92400E",
                                      border: "none",
                                      borderRadius: 6,
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    - Issue
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <div
                  style={{
                    padding: "12px 16px",
                    borderTop: "1px solid #F3F4F6",
                    fontSize: 12,
                    color: "#6B7280",
                  }}
                >
                  Showing {products.length} products
                </div>
              </div>
            </>
          )}

          {/* STOCK LOG TAB */}
          {tab === "movements" && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #E2EBE6",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr style={{ background: "#F3F7F4" }}>
                    {[
                      "Date & Time",
                      "Product",
                      "SKU",
                      "Type",
                      "Qty",
                      "Reference",
                      "Performed By",
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: "11px 14px",
                          textAlign: "left",
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#6B7280",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          borderBottom: "2px solid #E2EBE6",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {movements.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          padding: 40,
                          textAlign: "center",
                          color: "#6B7280",
                        }}
                      >
                        No stock movements yet
                      </td>
                    </tr>
                  ) : (
                    movements.map((m: any) => {
                      const typeColors: any = {
                        GOODS_RECEIVED: {
                          color: "#065F46",
                          bg: "#ECFDF5",
                          sign: "+",
                        },
                        STOCK_OUT: {
                          color: "#92400E",
                          bg: "#FEF3C7",
                          sign: "-",
                        },
                        ADJUSTMENT: {
                          color: "#1D4ED8",
                          bg: "#EFF6FF",
                          sign: "~",
                        },
                        RETURN: { color: "#5B21B6", bg: "#F5F3FF", sign: "+" },
                        DAMAGE: { color: "#B91C1C", bg: "#FEE2E2", sign: "-" },
                      };
                      const tc = typeColors[m.type] || {
                        color: "#374151",
                        bg: "#F3F4F6",
                        sign: "",
                      };
                      return (
                        <tr
                          key={m.id}
                          style={{ borderBottom: "1px solid #F3F4F6" }}
                        >
                          <td
                            style={{
                              padding: "11px 14px",
                              color: "#6B7280",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {new Date(m.createdAt).toLocaleString("en-NG")}
                          </td>
                          <td
                            style={{
                              padding: "11px 14px",
                              fontWeight: 600,
                              color: "#111827",
                            }}
                          >
                            {m.product?.name}
                          </td>
                          <td
                            style={{
                              padding: "11px 14px",
                              fontFamily: "monospace",
                              fontSize: 12,
                              color: "#6B7280",
                            }}
                          >
                            {m.product?.sku}
                          </td>
                          <td style={{ padding: "11px 14px" }}>
                            <Badge
                              text={m.type.replace("_", " ")}
                              color={tc.color}
                              bg={tc.bg}
                            />
                          </td>
                          <td
                            style={{
                              padding: "11px 14px",
                              fontWeight: 800,
                              color:
                                tc.sign === "+"
                                  ? "#10B981"
                                  : tc.sign === "-"
                                    ? "#EF4444"
                                    : "#1D4ED8",
                            }}
                          >
                            {tc.sign}
                            {m.quantity} {m.product?.unit}
                          </td>
                          <td
                            style={{
                              padding: "11px 14px",
                              color: "#6B7280",
                              fontFamily: "monospace",
                              fontSize: 12,
                            }}
                          >
                            {m.reference || "—"}
                          </td>
                          <td
                            style={{ padding: "11px 14px", color: "#374151" }}
                          >
                            {m.performedBy}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* CATEGORY STATS TAB */}
          {tab === "stats" && stats && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2,1fr)",
                gap: 14,
              }}
            >
              {stats.categoryBreakdown?.map((c: any) => (
                <div
                  key={c.name}
                  style={{
                    background: "#fff",
                    border: "1px solid #E2EBE6",
                    borderRadius: 12,
                    padding: 20,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 14,
                    }}
                  >
                    <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>
                      {c.name}
                    </h3>
                    <Badge
                      text={`${c.productCount} SKUs`}
                      color="#1B4D35"
                      bg="#EAF3ED"
                    />
                  </div>
                  <p
                    style={{
                      fontSize: 22,
                      fontWeight: 800,
                      color: "#111827",
                      margin: "0 0 4px",
                    }}
                  >
                    {formatNaira(c.totalValue)}
                  </p>
                  <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
                    Total inventory value
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stock Movement Modal */}
      {movModal && (
        <Modal
          title={
            movType === "GOODS_RECEIVED"
              ? "📥 Goods Received"
              : movType === "STOCK_OUT"
                ? "📤 Issue Stock"
                : "🔧 Adjust Stock"
          }
          onClose={() => setMovModal(false)}
        >
          {/* Product picker if none selected */}
          {!movProduct ? (
            <div>
              <p style={{ color: "#6B7280", fontSize: 13, marginBottom: 12 }}>
                Search and select a product:
              </p>
              <input
                placeholder="Type product name…"
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  border: "1px solid #E2EBE6",
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: "inherit",
                  marginBottom: 12,
                }}
                onChange={async (e) => {
                  if (e.target.value.length < 2) return;
                  const res = await apiCall(
                    `/inventory/products?search=${e.target.value}&limit=5`,
                    accessToken!,
                  );
                  setProducts(res.data || []);
                }}
              />
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  maxHeight: 200,
                  overflowY: "auto",
                }}
              >
                {products.map((p: any) => (
                  <div
                    key={p.id}
                    onClick={() => setMovProduct(p)}
                    style={{
                      padding: "10px 14px",
                      background: "#F3F7F4",
                      borderRadius: 8,
                      cursor: "pointer",
                      border: "1px solid #E2EBE6",
                    }}
                  >
                    <p
                      style={{
                        fontWeight: 700,
                        margin: "0 0 2px",
                        fontSize: 13,
                      }}
                    >
                      {p.name}
                    </p>
                    <p style={{ fontSize: 11, color: "#6B7280", margin: 0 }}>
                      {p.sku} · Stock: {p.qtyInStock} {p.unit}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={handleMovement}>
              {/* Product info */}
              <div
                style={{
                  background: "#EAF3ED",
                  borderRadius: 8,
                  padding: "10px 14px",
                  marginBottom: 16,
                }}
              >
                <p style={{ fontWeight: 700, margin: "0 0 2px", fontSize: 13 }}>
                  {movProduct.name}
                </p>
                <p style={{ fontSize: 12, color: "#1B4D35", margin: 0 }}>
                  SKU: {movProduct.sku} · Current stock:{" "}
                  <strong>
                    {movProduct.qtyInStock} {movProduct.unit}
                  </strong>
                </p>
              </div>

              {/* Type */}
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 5,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Movement Type
                </label>
                <select
                  value={movType}
                  onChange={(e) => setMovType(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                    background: "#fff",
                  }}
                >
                  <option value="GOODS_RECEIVED">
                    📥 Goods Received (Stock In)
                  </option>
                  <option value="STOCK_OUT">📤 Stock Issue (Stock Out)</option>
                  <option value="RETURN">↩️ Customer Return</option>
                  <option value="DAMAGE">💔 Damaged / Written Off</option>
                  <option value="ADJUSTMENT">🔧 Manual Adjustment</option>
                </select>
              </div>

              {/* Quantity */}
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 5,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Quantity ({movProduct.unit})
                </label>
                <input
                  type="number"
                  value={movQty}
                  onChange={(e) => setMovQty(e.target.value)}
                  min="1"
                  required
                  placeholder="Enter quantity"
                  style={{
                    width: "100%",
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {/* Reference */}
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 5,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Reference (optional)
                </label>
                <input
                  value={movRef}
                  onChange={(e) => setMovRef(e.target.value)}
                  placeholder="e.g. PO-2025-001, Invoice #123"
                  style={{
                    width: "100%",
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {/* Notes */}
              <div style={{ marginBottom: 18 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 5,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Notes (optional)
                </label>
                <textarea
                  value={movNotes}
                  onChange={(e) => setMovNotes(e.target.value)}
                  rows={2}
                  placeholder="Any additional notes…"
                  style={{
                    width: "100%",
                    padding: "9px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                    resize: "vertical",
                  }}
                />
              </div>

              {movMsg && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    marginBottom: 14,
                    fontSize: 13,
                    fontWeight: 600,
                    background: movMsg.startsWith("✅") ? "#ECFDF5" : "#FEE2E2",
                    color: movMsg.startsWith("✅") ? "#065F46" : "#B91C1C",
                  }}
                >
                  {movMsg}
                </div>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setMovProduct(null)}
                  style={{
                    flex: 1,
                    padding: 10,
                    background: "#F3F4F6",
                    border: "none",
                    borderRadius: 8,
                    fontSize: 13,
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={movLoading}
                  style={{
                    flex: 2,
                    padding: 10,
                    background: "#1B4D35",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: "pointer",
                    opacity: movLoading ? 0.7 : 1,
                  }}
                >
                  {movLoading ? "Processing…" : "Confirm Movement"}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
