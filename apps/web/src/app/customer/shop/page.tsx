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

function formatNaira(n: number) {
  return "₦" + Number(n).toLocaleString("en-NG");
}

export default function CustomerShop() {
  const { user, accessToken, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [orderMsg, setOrderMsg] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "CUSTOMER") {
      router.push("/login");
      return;
    }
    loadData();
  }, [hydrated, user]);

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    loadProducts();
  }, [search, catFilter]);

  async function loadData() {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    setLoading(true);
    try {
      const c = await apiCall("/inventory/categories", token);
      setCategories(Array.isArray(c) ? c : []);
      const params = new URLSearchParams({ limit: "100" });
      const res = await apiCall(`/inventory/products?${params}`, token);
      setProducts(res.data || []);
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.set("search", search);
    if (catFilter) params.set("categoryId", catFilter);
    const res = await apiCall(`/inventory/products?${params}`, token);
    setProducts(res.data || []);
  }

  function addToCart(productId: string) {
    setCart((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
  }

  function removeFromCart(productId: string) {
    setCart((prev) => {
      const updated = { ...prev };
      if (updated[productId] > 1) updated[productId]--;
      else delete updated[productId];
      return updated;
    });
  }

  function clearCart() {
    setCart({});
  }

  const cartItems = Object.entries(cart)
    .map(([productId, qty]) => {
      const product = products.find((p) => p.id === productId);
      return { product, qty };
    })
    .filter((i) => i.product);

  const cartTotal = cartItems.reduce(
    (sum, i) => sum + i.product.unitPrice * i.qty,
    0,
  );
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  async function placeOrder() {
    if (!address.trim()) {
      setOrderMsg("❌ Please enter a delivery address");
      return;
    }
    setPlacing(true);
    setOrderMsg("");
    try {
      const order = await apiCall("/orders", accessToken!, {
        method: "POST",
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            productId: i.product.id,
            quantity: i.qty,
          })),
          deliveryAddress: address,
          notes,
        }),
      });

      if (!order.id) {
        setOrderMsg(`❌ ${order.message || "Failed to place order"}`);
        return;
      }

      // Initialize Paystack payment
      const pay = await apiCall(`/orders/${order.id}/pay`, accessToken!, {
        method: "POST",
      });

      if (pay.authorizationUrl) {
        clearCart();
        setCheckoutOpen(false);
        setCartOpen(false);
        window.location.href = pay.authorizationUrl;
      } else {
        setOrderMsg(`❌ ${pay.message || "Payment initialization failed"}`);
      }
    } catch {
      setOrderMsg("❌ Network error. Try again.");
    } finally {
      setPlacing(false);
    }
  }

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
        minHeight: "100vh",
        background: "#F3F7F4",
        fontFamily: "'DM Sans',sans-serif",
      }}
    >
      <style>
        {
          "@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap)"
        }
      </style>

      {/* Header */}
      <div
        style={{
          background: "#1B4D35",
          padding: "0 24px",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 20 }}>🛒</span>
          <div>
            <p
              style={{
                color: "#f0fdf4",
                fontWeight: 800,
                fontSize: 15,
                margin: 0,
              }}
            >
              RS Abimbola Shop
            </p>
            <p
              style={{
                color: "rgba(255,255,255,0.5)",
                fontSize: 11,
                margin: 0,
              }}
            >
              WAMCO & Unilever products
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
            {user.name}
          </span>
          <button
            onClick={() => router.push("/customer/orders")}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: 8,
              padding: "6px 14px",
              color: "rgba(255,255,255,0.8)",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            My Orders
          </button>
          {/* Cart button */}
          <button
            onClick={() => setCartOpen(true)}
            style={{
              position: "relative",
              background: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "7px 14px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              color: "#1B4D35",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            🛒 Cart
            {cartCount > 0 && (
              <span
                style={{
                  background: "#EF4444",
                  color: "#fff",
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "1px 7px",
                }}
              >
                {cartCount}
              </span>
            )}
          </button>
          <button
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            style={{
              background: "none",
              border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: 8,
              padding: "6px 12px",
              color: "rgba(255,255,255,0.6)",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #E2EBE6",
          padding: "14px 24px",
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍  Search products…"
          style={{
            flex: 1,
            minWidth: 200,
            padding: "9px 14px",
            border: "1px solid #E2EBE6",
            borderRadius: 8,
            fontSize: 13,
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
            fontFamily: "inherit",
            background: "#fff",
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
        {(search || catFilter) && (
          <button
            onClick={() => {
              setSearch("");
              setCatFilter("");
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
        <span
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 13,
            color: "#6B7280",
          }}
        >
          {products.length} products available
        </span>
      </div>

      {/* Product grid */}
      <div style={{ padding: 24 }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 60, color: "#6B7280" }}>
            Loading products…
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            {products.map((p: any) => {
              const qty = cart[p.id] || 0;
              return (
                <div
                  key={p.id}
                  style={{
                    background: "#fff",
                    border: "1px solid #E2EBE6",
                    borderRadius: 12,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* Product image */}
                  {/* Product image */}
                  <div
                    style={{
                      height: 120,
                      background: "linear-gradient(135deg, #EAF3ED, #C4DDD0)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                      position: "relative",
                    }}
                  >
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          padding: 8,
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          (
                            e.currentTarget.nextElementSibling as HTMLElement
                          ).style.display = "flex";
                        }}
                      />
                    ) : null}
                    <div
                      style={{
                        display: p.imageUrl ? "none" : "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "100%",
                        height: "100%",
                        fontSize: 40,
                      }}
                    >
                      {p.category?.name === "Oral Care"
                        ? "🦷"
                        : p.category?.name === "Skin Care"
                          ? "🧴"
                          : p.category?.name === "Hair Care"
                            ? "💆"
                            : p.category?.name === "Deodorants"
                              ? "✨"
                              : p.category?.name === "Home Care"
                                ? "🏠"
                                : p.category?.name === "Foods & Spreads"
                                  ? "🍞"
                                  : p.category?.name === "Dairy & Milk"
                                    ? "🥛"
                                    : "📦"}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "14px 14px 12px",
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <p
                      style={{
                        fontSize: 11,
                        color: "#6B7280",
                        margin: "0 0 4px",
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {p.category?.name}
                    </p>
                    <p
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        margin: "0 0 6px",
                        color: "#111827",
                        lineHeight: 1.3,
                      }}
                    >
                      {p.name}
                    </p>
                    <p
                      style={{
                        fontSize: 12,
                        color: "#9CA3AF",
                        margin: "0 0 10px",
                        fontFamily: "monospace",
                      }}
                    >
                      {p.sku}
                    </p>
                    <div style={{ marginTop: "auto" }}>
                      <p
                        style={{
                          fontSize: 18,
                          fontWeight: 800,
                          color: "#1B4D35",
                          margin: "0 0 10px",
                        }}
                      >
                        {formatNaira(p.unitPrice)}
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 400,
                            color: "#9CA3AF",
                          }}
                        >
                          /{p.unit}
                        </span>
                      </p>
                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart(p.id)}
                          style={{
                            width: "100%",
                            padding: "9px",
                            background: "#1B4D35",
                            color: "#fff",
                            border: "none",
                            borderRadius: 8,
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Add to Cart
                        </button>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <button
                            onClick={() => removeFromCart(p.id)}
                            style={{
                              width: 34,
                              height: 34,
                              background: "#FEE2E2",
                              color: "#B91C1C",
                              border: "none",
                              borderRadius: 7,
                              fontSize: 18,
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            −
                          </button>
                          <span
                            style={{
                              flex: 1,
                              textAlign: "center",
                              fontWeight: 800,
                              fontSize: 16,
                            }}
                          >
                            {qty}
                          </span>
                          <button
                            onClick={() => addToCart(p.id)}
                            style={{
                              width: 34,
                              height: 34,
                              background: "#EAF3ED",
                              color: "#1B4D35",
                              border: "none",
                              borderRadius: 7,
                              fontSize: 18,
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cart sidebar */}
      {cartOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 100 }}>
          <div
            onClick={() => setCartOpen(false)}
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.4)",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: 400,
              background: "#fff",
              boxShadow: "-8px 0 32px rgba(0,0,0,0.15)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "18px 20px",
                borderBottom: "1px solid #E2EBE6",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
                🛒 Your Cart {cartCount > 0 && `(${cartCount})`}
              </h3>
              <button
                onClick={() => setCartOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 22,
                  cursor: "pointer",
                  color: "#6B7280",
                }}
              >
                ×
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                  color: "#6B7280",
                }}
              >
                <p style={{ fontSize: 40, margin: "0 0 12px" }}>🛒</p>
                <p style={{ fontSize: 14 }}>Your cart is empty</p>
                <button
                  onClick={() => setCartOpen(false)}
                  style={{
                    marginTop: 12,
                    padding: "8px 20px",
                    background: "#1B4D35",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <>
                <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                  {cartItems.map(({ product: p, qty }) => (
                    <div
                      key={p.id}
                      style={{
                        display: "flex",
                        gap: 12,
                        padding: "12px 0",
                        borderBottom: "1px solid #F3F4F6",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          background: "#EAF3ED",
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 22,
                          flexShrink: 0,
                        }}
                      >
                        {p.category?.name === "Oral Care"
                          ? "🦷"
                          : p.category?.name === "Skin Care"
                            ? "🧴"
                            : p.category?.name === "Hair Care"
                              ? "💆"
                              : p.category?.name === "Deodorants"
                                ? "✨"
                                : p.category?.name === "Home Care"
                                  ? "🏠"
                                  : p.category?.name === "Foods & Spreads"
                                    ? "🍞"
                                    : "📦"}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            margin: "0 0 2px",
                          }}
                        >
                          {p.name}
                        </p>
                        <p
                          style={{ fontSize: 12, color: "#6B7280", margin: 0 }}
                        >
                          {formatNaira(p.unitPrice)} × {qty} ={" "}
                          <strong style={{ color: "#1B4D35" }}>
                            {formatNaira(p.unitPrice * qty)}
                          </strong>
                        </p>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <button
                          onClick={() => removeFromCart(p.id)}
                          style={{
                            width: 28,
                            height: 28,
                            background: "#FEE2E2",
                            color: "#B91C1C",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 16,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          −
                        </button>
                        <span
                          style={{
                            fontWeight: 800,
                            minWidth: 20,
                            textAlign: "center",
                          }}
                        >
                          {qty}
                        </span>
                        <button
                          onClick={() => addToCart(p.id)}
                          style={{
                            width: 28,
                            height: 28,
                            background: "#EAF3ED",
                            color: "#1B4D35",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 16,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ padding: 16, borderTop: "1px solid #E2EBE6" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 16,
                    }}
                  >
                    <span style={{ fontSize: 15, fontWeight: 600 }}>Total</span>
                    <span
                      style={{
                        fontSize: 20,
                        fontWeight: 800,
                        color: "#1B4D35",
                      }}
                    >
                      {formatNaira(cartTotal)}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      setCheckoutOpen(true);
                    }}
                    style={{
                      width: "100%",
                      padding: 12,
                      background: "#1B4D35",
                      color: "#fff",
                      border: "none",
                      borderRadius: 10,
                      fontSize: 15,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Proceed to Checkout →
                  </button>
                  <button
                    onClick={clearCart}
                    style={{
                      width: "100%",
                      padding: 9,
                      background: "none",
                      border: "none",
                      color: "#EF4444",
                      fontSize: 13,
                      cursor: "pointer",
                      marginTop: 8,
                    }}
                  >
                    Clear Cart
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {checkoutOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 200,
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
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0 }}>
                🧾 Checkout
              </h3>
              <button
                onClick={() => setCheckoutOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 22,
                  cursor: "pointer",
                  color: "#6B7280",
                }}
              >
                ×
              </button>
            </div>

            {/* Order summary */}
            <div
              style={{
                background: "#F3F7F4",
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
              }}
            >
              {cartItems.map(({ product: p, qty }) => (
                <div
                  key={p.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    marginBottom: 6,
                  }}
                >
                  <span>
                    {p.name} × {qty}
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    {formatNaira(p.unitPrice * qty)}
                  </span>
                </div>
              ))}
              <div
                style={{
                  borderTop: "1px solid #E2EBE6",
                  marginTop: 8,
                  paddingTop: 8,
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: 800,
                  fontSize: 15,
                }}
              >
                <span>Total</span>
                <span style={{ color: "#1B4D35" }}>
                  {formatNaira(cartTotal)}
                </span>
              </div>
            </div>

            {/* Delivery address */}
            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#374151",
                  marginBottom: 5,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Delivery Address *
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={2}
                placeholder="Enter full delivery address…"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  border: "1px solid #E2EBE6",
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#374151",
                  marginBottom: 5,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Notes{" "}
                <span style={{ fontWeight: 400, color: "#9CA3AF" }}>
                  (optional)
                </span>
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special instructions…"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  border: "1px solid #E2EBE6",
                  borderRadius: 8,
                  fontSize: 13,
                  fontFamily: "inherit",
                }}
              />
            </div>

            {orderMsg && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  marginBottom: 14,
                  fontSize: 13,
                  fontWeight: 600,
                  background: orderMsg.startsWith("✅") ? "#ECFDF5" : "#FEE2E2",
                  color: orderMsg.startsWith("✅") ? "#065F46" : "#B91C1C",
                }}
              >
                {orderMsg}
              </div>
            )}

            <button
              onClick={placeOrder}
              disabled={placing}
              style={{
                width: "100%",
                padding: 13,
                background: "#1B4D35",
                color: "#fff",
                border: "none",
                borderRadius: 10,
                fontSize: 15,
                fontWeight: 800,
                cursor: "pointer",
                opacity: placing ? 0.7 : 1,
              }}
            >
              {placing
                ? "Processing…"
                : `Pay ${formatNaira(cartTotal)} with Paystack`}
            </button>
            <p
              style={{
                fontSize: 11,
                color: "#9CA3AF",
                textAlign: "center",
                margin: "10px 0 0",
              }}
            >
              🔒 Secured by Paystack · Card, Bank Transfer & USSD accepted
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
