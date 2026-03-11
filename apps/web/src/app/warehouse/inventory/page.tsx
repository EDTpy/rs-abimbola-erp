"use client";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1";
function apiCall(path: string, token: string, options?: any) {
  return fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options?.headers,
    },
  }).then((r) => r.json());
}

function Badge({ text, color, bg }: any) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color,
        background: bg,
        padding: "3px 10px",
        borderRadius: 20,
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
          maxWidth: 460,
          boxShadow: "0 24px 64px rgba(0,0,0,0.2)",
          maxHeight: "90vh",
          overflowY: "auto",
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
              fontSize: 22,
              cursor: "pointer",
              color: "#6B7280",
              lineHeight: 1,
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

export default function WarehouseInventory() {
  const { user, accessToken, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"stock" | "receive" | "log">("stock");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");

  // Barcode scanner state
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scannedProduct, setScannedProduct] = useState<any>(null);
  const [scanError, setScanError] = useState("");

  // Movement form
  const [movProduct, setMovProduct] = useState<any>(null);
  const [movType, setMovType] = useState("GOODS_RECEIVED");
  const [movQty, setMovQty] = useState("");
  const [movRef, setMovRef] = useState("");
  const [movNotes, setMovNotes] = useState("");
  const [movLoading, setMovLoading] = useState(false);
  const [movMsg, setMovMsg] = useState("");
  const [movModal, setMovModal] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || (user.role !== "WAREHOUSE" && user.role !== "ADMIN")) {
      router.push("/login");
      return;
    }
    loadAll();
  }, [hydrated, user]);

  useEffect(() => {
    if (!accessToken) return;
    loadProducts();
  }, [search, catFilter]);

  async function loadAll() {
    setLoading(true);
    try {
      const [c, m] = await Promise.all([
        apiCall("/inventory/categories", accessToken!),
        apiCall("/inventory/movements?limit=50", accessToken!),
      ]);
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
    const res = await apiCall(`/inventory/products?${params}`, accessToken!);
    setProducts(res.data || []);
  }

  async function scanBarcode() {
    if (!barcodeInput.trim()) return;
    setScanError("");
    setScannedProduct(null);
    try {
      const p = await apiCall(
        `/inventory/products/barcode/${barcodeInput.trim()}`,
        accessToken!,
      );
      if (p.id) {
        setScannedProduct(p);
        openMovModal(p, "GOODS_RECEIVED");
      } else {
        setScanError("No product found with this barcode");
      }
    } catch {
      setScanError("Scan failed — check the barcode and try again");
    }
    setBarcodeInput("");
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
          `✅ Done! ${movProduct.name}: ${res.previousQty} → ${res.newQty} ${movProduct.unit}`,
        );
        loadAll();
        setTimeout(() => {
          setMovModal(false);
          setMovMsg("");
        }, 2200);
      } else {
        setMovMsg(`❌ ${res.message || "Error"}`);
      }
    } catch {
      setMovMsg("❌ Network error");
    } finally {
      setMovLoading(false);
    }
  }

  function stockStatus(p: any) {
    if (p.qtyInStock === 0)
      return { label: "Out of Stock", color: "#B91C1C", bg: "#FEE2E2" };
    if (p.qtyInStock < p.minStockLevel)
      return { label: "Low Stock", color: "#92400E", bg: "#FEF3C7" };
    return { label: "In Stock", color: "#065F46", bg: "#ECFDF5" };
  }

  const navLinks = [
    {
      label: "Dashboard",
      path:
        user?.role === "ADMIN" ? "/admin/dashboard" : "/warehouse/dashboard",
      icon: "⊞",
    },
    {
      label: "Inventory",
      path:
        user?.role === "ADMIN" ? "/admin/inventory" : "/warehouse/inventory",
      icon: "📦",
      active: true,
    },
  ];

  if (!hydrated || !user)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F3F7F4",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 40,
              height: 40,
              border: "3px solid #E2EBE6",
              borderTopColor: "#1B4D35",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          <p style={{ color: "#6B7280", fontSize: 14 }}>Loading…</p>
        </div>
        <style>
          {
            "@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}"
          }
        </style>
      </div>
    );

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
          width: 200,
          background: "#0F2318",
          flexShrink: 0,
          position: "fixed",
          top: 0,
          left: 0,
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          zIndex: 10,
        }}
      >
        <div
          style={{
            padding: "18px 14px 14px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <p
            style={{
              color: "#f0fdf4",
              fontSize: 13,
              fontWeight: 800,
              margin: "0 0 2px",
            }}
          >
            RS Abimbola
          </p>
          <p
            style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, margin: 0 }}
          >
            Warehouse Portal
          </p>
        </div>
        <nav style={{ flex: 1, padding: "10px 8px" }}>
          {navLinks.map((l) => (
            <div
              key={l.label}
              onClick={() => router.push(l.path)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "9px 12px",
                borderRadius: 8,
                marginBottom: 2,
                cursor: "pointer",
                background: l.active ? "rgba(255,255,255,0.12)" : "transparent",
                color: l.active ? "#86efac" : "rgba(255,255,255,0.55)",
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
            padding: "12px 14px",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <p
            style={{
              color: "rgba(255,255,255,0.7)",
              fontSize: 12,
              fontWeight: 600,
              margin: "0 0 2px",
            }}
          >
            {user.name}
          </p>
          <p
            style={{
              color: "rgba(255,255,255,0.3)",
              fontSize: 10,
              margin: "0 0 8px",
              textTransform: "uppercase",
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
              padding: 6,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 6,
              color: "rgba(255,255,255,0.5)",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ marginLeft: 200, flex: 1 }}>
        {/* Header */}
        <div
          style={{
            background: "#fff",
            borderBottom: "1px solid #E2EBE6",
            padding: "0 24px",
            height: 54,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 5,
          }}
        >
          <div>
            <h1 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
              Warehouse Inventory
            </h1>
            <p style={{ fontSize: 11, color: "#6B7280", margin: 0 }}>
              WAMCO & Unilever product stock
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
            📥 Receive Goods
          </button>
        </div>

        <div style={{ padding: 20 }}>
          {/* Quick stats */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 12,
              marginBottom: 20,
            }}
          >
            {[
              { label: "Total SKUs", value: products.length, color: "#1B4D35" },
              {
                label: "Low Stock",
                value: products.filter(
                  (p) => p.qtyInStock < p.minStockLevel && p.qtyInStock > 0,
                ).length,
                color: "#F59E0B",
              },
              {
                label: "Out of Stock",
                value: products.filter((p) => p.qtyInStock === 0).length,
                color: "#EF4444",
              },
              {
                label: "Movements Today",
                value: movements.filter(
                  (m) =>
                    new Date(m.createdAt).toDateString() ===
                    new Date().toDateString(),
                ).length,
                color: "#1D4ED8",
              },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 10,
                  padding: "14px 16px",
                  borderLeft: `4px solid ${s.color}`,
                }}
              >
                <p
                  style={{
                    fontSize: 11,
                    color: "#6B7280",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    margin: "0 0 6px",
                  }}
                >
                  {s.label}
                </p>
                <p
                  style={{
                    fontSize: 24,
                    fontWeight: 800,
                    margin: 0,
                    color: "#111827",
                  }}
                >
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: 4,
              marginBottom: 16,
              background: "#fff",
              padding: 4,
              borderRadius: 10,
              border: "1px solid #E2EBE6",
              width: "fit-content",
            }}
          >
            {[
              { key: "stock", label: "📦 Stock List" },
              { key: "receive", label: "📥 Goods Receiving" },
              { key: "log", label: "📋 Movement Log" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as any)}
                style={{
                  padding: "7px 16px",
                  borderRadius: 7,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: tab === t.key ? "#1B4D35" : "transparent",
                  color: tab === t.key ? "#fff" : "#6B7280",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* STOCK LIST TAB */}
          {tab === "stock" && (
            <>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  marginBottom: 14,
                  flexWrap: "wrap",
                }}
              >
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="🔍  Search product, SKU or barcode…"
                  style={{
                    flex: 1,
                    minWidth: 200,
                    padding: "8px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                    background: "#fff",
                  }}
                />
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  style={{
                    padding: "8px 14px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 8,
                    fontSize: 13,
                    fontFamily: "inherit",
                    background: "#fff",
                    minWidth: 150,
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {(search || catFilter) && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setCatFilter("");
                    }}
                    style={{
                      padding: "8px 14px",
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
                          "Product Name",
                          "SKU",
                          "Location",
                          "Stock",
                          "Min Level",
                          "Status",
                          "Action",
                        ].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: "10px 14px",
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
                              padding: 32,
                              textAlign: "center",
                              color: "#6B7280",
                            }}
                          >
                            Loading…
                          </td>
                        </tr>
                      ) : (
                        products.map((p: any) => {
                          const s = stockStatus(p);
                          return (
                            <tr
                              key={p.id}
                              style={{
                                borderBottom: "1px solid #F3F4F6",
                                background:
                                  p.qtyInStock < p.minStockLevel
                                    ? "#FFFBF0"
                                    : "white",
                              }}
                            >
                              <td style={{ padding: "11px 14px" }}>
                                <p
                                  style={{
                                    fontWeight: 700,
                                    margin: "0 0 1px",
                                    fontSize: 13,
                                  }}
                                >
                                  {p.name}
                                </p>
                                <p
                                  style={{
                                    fontSize: 11,
                                    color: "#9CA3AF",
                                    margin: 0,
                                  }}
                                >
                                  {p.category?.name}
                                </p>
                              </td>
                              <td
                                style={{
                                  padding: "11px 14px",
                                  fontFamily: "monospace",
                                  fontSize: 12,
                                  color: "#374151",
                                }}
                              >
                                {p.sku}
                              </td>
                              <td
                                style={{
                                  padding: "11px 14px",
                                  fontSize: 12,
                                  color: "#6B7280",
                                }}
                              >
                                {p.warehouseLocation}
                              </td>
                              <td
                                style={{
                                  padding: "11px 14px",
                                  fontWeight: 800,
                                  fontSize: 15,
                                  color:
                                    p.qtyInStock === 0
                                      ? "#EF4444"
                                      : p.qtyInStock < p.minStockLevel
                                        ? "#F59E0B"
                                        : "#111827",
                                }}
                              >
                                {p.qtyInStock.toLocaleString()}{" "}
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 400,
                                    color: "#9CA3AF",
                                  }}
                                >
                                  {p.unit}
                                </span>
                              </td>
                              <td
                                style={{
                                  padding: "11px 14px",
                                  fontSize: 13,
                                  color: "#6B7280",
                                }}
                              >
                                {p.minStockLevel.toLocaleString()}
                              </td>
                              <td style={{ padding: "11px 14px" }}>
                                <Badge
                                  text={s.label}
                                  color={s.color}
                                  bg={s.bg}
                                />
                              </td>
                              <td style={{ padding: "11px 14px" }}>
                                <div style={{ display: "flex", gap: 5 }}>
                                  <button
                                    onClick={() =>
                                      openMovModal(p, "GOODS_RECEIVED")
                                    }
                                    style={{
                                      padding: "5px 9px",
                                      background: "#EAF3ED",
                                      color: "#1B4D35",
                                      border: "none",
                                      borderRadius: 5,
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    +In
                                  </button>
                                  <button
                                    onClick={() => openMovModal(p, "STOCK_OUT")}
                                    style={{
                                      padding: "5px 9px",
                                      background: "#FEF3C7",
                                      color: "#92400E",
                                      border: "none",
                                      borderRadius: 5,
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    −Out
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
                    padding: "10px 16px",
                    borderTop: "1px solid #F3F4F6",
                    fontSize: 12,
                    color: "#6B7280",
                  }}
                >
                  {products.length} products shown
                </div>
              </div>
            </>
          )}

          {/* GOODS RECEIVING TAB */}
          {tab === "receive" && (
            <div style={{ maxWidth: 560 }}>
              {/* Barcode scanner */}
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 12,
                  padding: 22,
                  marginBottom: 16,
                }}
              >
                <h3
                  style={{ fontSize: 15, fontWeight: 800, margin: "0 0 4px" }}
                >
                  📷 Barcode Scanner
                </h3>
                <p
                  style={{ fontSize: 13, color: "#6B7280", margin: "0 0 14px" }}
                >
                  Scan a product barcode or type it manually to quickly find and
                  receive stock.
                </p>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && scanBarcode()}
                    placeholder="Scan or type barcode…"
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      border: "1px solid #E2EBE6",
                      borderRadius: 8,
                      fontSize: 14,
                      fontFamily: "monospace",
                    }}
                    autoFocus
                  />
                  <button
                    onClick={scanBarcode}
                    style={{
                      padding: "10px 18px",
                      background: "#1B4D35",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Search
                  </button>
                </div>
                {scanError && (
                  <p
                    style={{
                      fontSize: 13,
                      color: "#B91C1C",
                      margin: "8px 0 0",
                      background: "#FEE2E2",
                      padding: "8px 12px",
                      borderRadius: 6,
                    }}
                  >
                    {scanError}
                  </p>
                )}
                {scannedProduct && (
                  <div
                    style={{
                      marginTop: 12,
                      background: "#EAF3ED",
                      border: "1px solid #C4DDD0",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <p
                      style={{
                        fontWeight: 700,
                        margin: "0 0 2px",
                        color: "#1B4D35",
                      }}
                    >
                      ✅ Found: {scannedProduct.name}
                    </p>
                    <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
                      SKU: {scannedProduct.sku} · Stock:{" "}
                      {scannedProduct.qtyInStock} {scannedProduct.unit}
                    </p>
                  </div>
                )}
              </div>

              {/* Manual receive */}
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 12,
                  padding: 22,
                }}
              >
                <h3
                  style={{ fontSize: 15, fontWeight: 800, margin: "0 0 4px" }}
                >
                  📥 Receive Stock Manually
                </h3>
                <p
                  style={{ fontSize: 13, color: "#6B7280", margin: "0 0 14px" }}
                >
                  Select a product from the list to record a goods received
                  entry.
                </p>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    maxHeight: 300,
                    overflowY: "auto",
                  }}
                >
                  {products.slice(0, 20).map((p: any) => (
                    <div
                      key={p.id}
                      onClick={() => openMovModal(p, "GOODS_RECEIVED")}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        background: "#F3F7F4",
                        borderRadius: 8,
                        cursor: "pointer",
                        border: "1px solid #E2EBE6",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "#EAF3ED")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "#F3F7F4")
                      }
                    >
                      <div>
                        <p
                          style={{
                            fontWeight: 700,
                            margin: "0 0 2px",
                            fontSize: 13,
                          }}
                        >
                          {p.name}
                        </p>
                        <p
                          style={{ fontSize: 11, color: "#6B7280", margin: 0 }}
                        >
                          {p.sku} · {p.warehouseLocation}
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <p
                          style={{
                            fontWeight: 800,
                            margin: "0 0 2px",
                            color: "#111827",
                          }}
                        >
                          {p.qtyInStock.toLocaleString()} {p.unit}
                        </p>
                        <Badge
                          text={stockStatus(p).label}
                          color={stockStatus(p).color}
                          bg={stockStatus(p).bg}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MOVEMENT LOG TAB */}
          {tab === "log" && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #E2EBE6",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 18px",
                  borderBottom: "1px solid #E2EBE6",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>
                  Recent Stock Movements
                </h3>
                <span style={{ fontSize: 12, color: "#6B7280" }}>
                  Last 50 entries
                </span>
              </div>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr style={{ background: "#F3F7F4" }}>
                    {["Time", "Product", "Type", "Qty", "Reference", "By"].map(
                      (h) => (
                        <th
                          key={h}
                          style={{
                            padding: "10px 14px",
                            textAlign: "left",
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#6B7280",
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                            borderBottom: "2px solid #E2EBE6",
                          }}
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {movements.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          padding: 32,
                          textAlign: "center",
                          color: "#6B7280",
                        }}
                      >
                        No movements recorded yet
                      </td>
                    </tr>
                  ) : (
                    movements.map((m: any) => {
                      const isIn = ["GOODS_RECEIVED", "RETURN"].includes(
                        m.type,
                      );
                      const isOut = ["STOCK_OUT", "DAMAGE"].includes(m.type);
                      return (
                        <tr
                          key={m.id}
                          style={{ borderBottom: "1px solid #F3F4F6" }}
                        >
                          <td
                            style={{
                              padding: "10px 14px",
                              color: "#6B7280",
                              fontSize: 12,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {new Date(m.createdAt).toLocaleString("en-NG", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td
                            style={{
                              padding: "10px 14px",
                              fontWeight: 600,
                              color: "#111827",
                            }}
                          >
                            <p style={{ margin: "0 0 1px" }}>
                              {m.product?.name}
                            </p>
                            <p
                              style={{
                                fontSize: 11,
                                color: "#9CA3AF",
                                margin: 0,
                                fontFamily: "monospace",
                              }}
                            >
                              {m.product?.sku}
                            </p>
                          </td>
                          <td style={{ padding: "10px 14px" }}>
                            <Badge
                              text={m.type.replace("_", " ")}
                              color={
                                isIn ? "#065F46" : isOut ? "#B91C1C" : "#1D4ED8"
                              }
                              bg={
                                isIn ? "#ECFDF5" : isOut ? "#FEE2E2" : "#EFF6FF"
                              }
                            />
                          </td>
                          <td
                            style={{
                              padding: "10px 14px",
                              fontWeight: 800,
                              color: isIn
                                ? "#10B981"
                                : isOut
                                  ? "#EF4444"
                                  : "#1D4ED8",
                            }}
                          >
                            {isIn ? "+" : isOut ? "-" : "~"}
                            {m.quantity} {m.product?.unit}
                          </td>
                          <td
                            style={{
                              padding: "10px 14px",
                              color: "#6B7280",
                              fontFamily: "monospace",
                              fontSize: 12,
                            }}
                          >
                            {m.reference || "—"}
                          </td>
                          <td
                            style={{
                              padding: "10px 14px",
                              color: "#374151",
                              fontSize: 12,
                            }}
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
        </div>
      </div>

      {/* Movement Modal */}
      {movModal && (
        <Modal
          title={
            movType === "GOODS_RECEIVED"
              ? "📥 Receive Stock"
              : movType === "STOCK_OUT"
                ? "📤 Issue Stock"
                : "🔧 Stock Adjustment"
          }
          onClose={() => setMovModal(false)}
        >
          {!movProduct ? (
            <div>
              <p style={{ color: "#6B7280", fontSize: 13, marginBottom: 10 }}>
                Select a product to continue:
              </p>
              <input
                placeholder="Type to search…"
                autoFocus
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  border: "1px solid #E2EBE6",
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: "inherit",
                  marginBottom: 10,
                }}
                onChange={async (e) => {
                  if (e.target.value.length < 2) return;
                  const res = await apiCall(
                    `/inventory/products?search=${e.target.value}&limit=6`,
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
                  maxHeight: 220,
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
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#EAF3ED")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "#F3F7F4")
                    }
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
              <div
                style={{
                  background: "#EAF3ED",
                  borderRadius: 8,
                  padding: "10px 14px",
                  marginBottom: 14,
                }}
              >
                <p
                  style={{
                    fontWeight: 700,
                    margin: "0 0 2px",
                    fontSize: 13,
                    color: "#111827",
                  }}
                >
                  {movProduct.name}
                </p>
                <p style={{ fontSize: 12, color: "#1B4D35", margin: 0 }}>
                  SKU: {movProduct.sku} · Location:{" "}
                  {movProduct.warehouseLocation} · Stock:{" "}
                  <strong>
                    {movProduct.qtyInStock} {movProduct.unit}
                  </strong>
                </p>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 4,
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
                    padding: "9px 12px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 7,
                    fontSize: 13,
                    fontFamily: "inherit",
                    background: "#fff",
                  }}
                >
                  <option value="GOODS_RECEIVED">📥 Goods Received</option>
                  <option value="STOCK_OUT">📤 Stock Issue / Pick</option>
                  <option value="RETURN">↩️ Customer Return</option>
                  <option value="DAMAGE">💔 Damage / Write-off</option>
                  <option value="ADJUSTMENT">🔧 Manual Adjustment</option>
                </select>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 4,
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
                  placeholder="0"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 7,
                    fontSize: 14,
                    fontFamily: "inherit",
                  }}
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Reference{" "}
                  <span style={{ fontWeight: 400, color: "#9CA3AF" }}>
                    (optional)
                  </span>
                </label>
                <input
                  value={movRef}
                  onChange={(e) => setMovRef(e.target.value)}
                  placeholder="Invoice #, PO number…"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 7,
                    fontSize: 13,
                    fontFamily: "inherit",
                  }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#374151",
                    marginBottom: 4,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Notes{" "}
                  <span style={{ fontWeight: 400, color: "#9CA3AF" }}>
                    (optional)
                  </span>
                </label>
                <textarea
                  value={movNotes}
                  onChange={(e) => setMovNotes(e.target.value)}
                  rows={2}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #E2EBE6",
                    borderRadius: 7,
                    fontSize: 13,
                    fontFamily: "inherit",
                    resize: "vertical",
                  }}
                />
              </div>

              {movMsg && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 7,
                    marginBottom: 12,
                    fontSize: 13,
                    fontWeight: 600,
                    background: movMsg.startsWith("✅") ? "#ECFDF5" : "#FEE2E2",
                    color: movMsg.startsWith("✅") ? "#065F46" : "#B91C1C",
                  }}
                >
                  {movMsg}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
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
                  {movLoading ? "Saving…" : "Confirm"}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
