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

function StatusBadge({ status }: { status: string }) {
  const colors: any = {
    PENDING: { color: "#92400E", bg: "#FEF3C7" },
    CONFIRMED: { color: "#1D4ED8", bg: "#EFF6FF" },
    PROCESSING: { color: "#5B21B6", bg: "#F5F3FF" },
    READY_FOR_DISPATCH: { color: "#065F46", bg: "#ECFDF5" },
    IN_TRANSIT: { color: "#0369A1", bg: "#E0F2FE" },
    DELIVERING: { color: "#B45309", bg: "#FFFBEB" },
    DELIVERED: { color: "#065F46", bg: "#ECFDF5" },
    CANCELLED: { color: "#B91C1C", bg: "#FEE2E2" },
  };
  const c = colors[status] || { color: "#374151", bg: "#F3F4F6" };
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color: c.color,
        background: c.bg,
        padding: "3px 10px",
        borderRadius: 20,
        whiteSpace: "nowrap",
      }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

function PayBadge({ status }: { status: string }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        color: status === "PAID" ? "#065F46" : "#B91C1C",
        background: status === "PAID" ? "#ECFDF5" : "#FEE2E2",
        padding: "3px 10px",
        borderRadius: 20,
      }}
    >
      {status}
    </span>
  );
}

export default function AdminOrders() {
  const { user, accessToken, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState("");

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "ADMIN") {
      router.push("/login");
      return;
    }
    loadAll();
  }, [hydrated, user]);

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    loadOrders();
  }, [search, statusFilter]);

  async function loadAll() {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    setLoading(true);
    try {
      const [s, o] = await Promise.all([
        apiCall("/orders/stats", token),
        apiCall("/orders?limit=50", token),
      ]);
      setStats(s);
      setOrders(o.data || []);
    } finally {
      setLoading(false);
    }
  }

  async function loadOrders() {
    const token = useAuthStore.getState().accessToken;
    if (!token) return;
    const params = new URLSearchParams({ limit: "50" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    const res = await apiCall(`/orders?${params}`, token);
    setOrders(res.data || []);
  }

  async function updateStatus(orderId: string, status: string) {
    const token = useAuthStore.getState().accessToken;
    setUpdating(true);
    setUpdateMsg("");
    try {
      const res = await apiCall(`/orders/${orderId}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (res.id) {
        setUpdateMsg(`✅ Order updated to ${status.replace(/_/g, " ")}`);
        setSelected(res);
        loadOrders();
        setTimeout(() => setUpdateMsg(""), 3000);
      } else {
        setUpdateMsg(`❌ ${res.message || "Update failed"}`);
      }
    } catch {
      setUpdateMsg("❌ Network error");
    } finally {
      setUpdating(false);
    }
  }

  const sidebarLinks = [
    { label: "Dashboard", path: "/admin/dashboard", icon: "⊞" },
    { label: "Inventory", path: "/admin/inventory", icon: "📦" },
    { label: "Orders", path: "/admin/orders", icon: "🧾", active: true },
    { label: "Fleet", path: "/admin/fleet", icon: "🚛" },
    { label: "Staff", path: "/admin/staff", icon: "👥" },
    { label: "Reports", path: "/admin/reports", icon: "📊" },
  ];

  const STATUS_OPTIONS = [
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_DISPATCH",
    "IN_TRANSIT",
    "DELIVERING",
    "DELIVERED",
    "CANCELLED",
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
          "@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap)"
        }
      </style>

      {/* Sidebar */}
      <div
        style={{
          width: 220,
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
      <div style={{ marginLeft: 220, flex: 1 }}>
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
            <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>Orders</h1>
            <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
              Manage customer orders
            </p>
          </div>
        </div>

        <div style={{ padding: 24 }}>
          {/* Stats */}
          {stats && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6,1fr)",
                gap: 12,
                marginBottom: 24,
              }}
            >
              {[
                { label: "Total", value: stats.total, color: "#1B4D35" },
                { label: "Pending", value: stats.pending, color: "#F59E0B" },
                {
                  label: "Confirmed",
                  value: stats.confirmed,
                  color: "#1D4ED8",
                },
                {
                  label: "Processing",
                  value: stats.processing,
                  color: "#5B21B6",
                },
                {
                  label: "In Transit",
                  value: stats.inTransit,
                  color: "#0369A1",
                },
                {
                  label: "Delivered",
                  value: stats.delivered,
                  color: "#10B981",
                },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    background: "#fff",
                    border: "1px solid #E2EBE6",
                    borderRadius: 10,
                    padding: "14px 16px",
                    borderTop: `3px solid ${s.color}`,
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
                  <p style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Revenue card */}
          {stats && (
            <div
              style={{
                background: "linear-gradient(135deg, #1B4D35, #0F2318)",
                borderRadius: 12,
                padding: "18px 22px",
                marginBottom: 20,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <p
                  style={{
                    color: "rgba(255,255,255,0.6)",
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    margin: "0 0 4px",
                  }}
                >
                  Total Revenue (Paid Orders)
                </p>
                <p
                  style={{
                    color: "#86efac",
                    fontSize: 28,
                    fontWeight: 800,
                    margin: 0,
                  }}
                >
                  {formatNaira(stats.totalRevenue)}
                </p>
              </div>
              <span style={{ fontSize: 40 }}></span>
            </div>
          )}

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
              placeholder="🔍  Search by order number or customer…"
              style={{
                flex: 1,
                minWidth: 220,
                padding: "9px 14px",
                border: "1px solid #E2EBE6",
                borderRadius: 8,
                fontSize: 13,
                fontFamily: "inherit",
                background: "#fff",
              }}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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
              <option value="">All Statuses</option>
              {[
                "PENDING",
                "CONFIRMED",
                "PROCESSING",
                "READY_FOR_DISPATCH",
                "IN_TRANSIT",
                "DELIVERING",
                "DELIVERED",
                "CANCELLED",
              ].map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            {(search || statusFilter) && (
              <button
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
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

          {/* Table + Detail split view */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: selected ? "1fr 380px" : "1fr",
              gap: 16,
            }}
          >
            {/* Orders table */}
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
                      "Order #",
                      "Customer",
                      "Items",
                      "Total",
                      "Payment",
                      "Status",
                      "Date",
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
                        Loading orders…
                      </td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          padding: 40,
                          textAlign: "center",
                          color: "#6B7280",
                        }}
                      >
                        No orders found
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr
                        key={order.id}
                        onClick={() =>
                          setSelected(selected?.id === order.id ? null : order)
                        }
                        style={{
                          borderBottom: "1px solid #F3F4F6",
                          cursor: "pointer",
                          background:
                            selected?.id === order.id ? "#F3F7F4" : "white",
                        }}
                      >
                        <td
                          style={{
                            padding: "12px 14px",
                            fontWeight: 800,
                            color: "#1B4D35",
                            fontFamily: "monospace",
                            fontSize: 12,
                          }}
                        >
                          {order.orderNumber}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <p
                            style={{
                              fontWeight: 700,
                              margin: "0 0 2px",
                              fontSize: 13,
                            }}
                          >
                            {order.customer?.name}
                          </p>
                          <p
                            style={{
                              fontSize: 11,
                              color: "#9CA3AF",
                              margin: 0,
                            }}
                          >
                            {order.customer?.phone}
                          </p>
                        </td>
                        <td style={{ padding: "12px 14px", color: "#374151" }}>
                          {order.items?.length} item
                          {order.items?.length !== 1 ? "s" : ""}
                        </td>
                        <td style={{ padding: "12px 14px", fontWeight: 700 }}>
                          {formatNaira(order.totalAmount)}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <PayBadge status={order.paymentStatus} />
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <StatusBadge status={order.status} />
                        </td>
                        <td
                          style={{
                            padding: "12px 14px",
                            color: "#6B7280",
                            fontSize: 12,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {new Date(order.createdAt).toLocaleDateString(
                            "en-NG",
                            { day: "numeric", month: "short" },
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div
                style={{
                  padding: "10px 16px",
                  borderTop: "1px solid #F3F4F6",
                  fontSize: 12,
                  color: "#6B7280",
                }}
              >
                {orders.length} orders shown
              </div>
            </div>

            {/* Order detail panel */}
            {selected && (
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 12,
                  padding: 20,
                  height: "fit-content",
                  position: "sticky",
                  top: 72,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>
                    {selected.orderNumber}
                  </h3>
                  <button
                    onClick={() => setSelected(null)}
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

                {/* Customer */}
                <div
                  style={{
                    background: "#F3F7F4",
                    borderRadius: 8,
                    padding: "10px 14px",
                    marginBottom: 14,
                  }}
                >
                  <p
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#6B7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      margin: "0 0 6px",
                    }}
                  >
                    Customer
                  </p>
                  <p
                    style={{ fontWeight: 700, margin: "0 0 2px", fontSize: 13 }}
                  >
                    {selected.customer?.name}
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#6B7280",
                      margin: "0 0 2px",
                    }}
                  >
                    {selected.customer?.email}
                  </p>
                  <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
                    {selected.customer?.phone}
                  </p>
                </div>

                {/* Items */}
                <div style={{ marginBottom: 14 }}>
                  <p
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#6B7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      margin: "0 0 8px",
                    }}
                  >
                    Items
                  </p>
                  {selected.items?.map((item: any) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        padding: "5px 0",
                        borderBottom: "1px solid #F3F4F6",
                      }}
                    >
                      <span style={{ color: "#374151" }}>
                        {item.product?.name} × {item.quantity}
                      </span>
                      <span style={{ fontWeight: 700 }}>
                        {formatNaira(item.subtotal)}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 14,
                      fontWeight: 800,
                      padding: "8px 0 0",
                    }}
                  >
                    <span>Total</span>
                    <span style={{ color: "#1B4D35" }}>
                      {formatNaira(selected.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Delivery */}
                <div style={{ marginBottom: 16 }}>
                  <p
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#6B7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      margin: "0 0 4px",
                    }}
                  >
                    Delivery Address
                  </p>
                  <p style={{ fontSize: 13, color: "#374151", margin: 0 }}>
                    {selected.deliveryAddress}
                  </p>
                  {selected.notes && (
                    <p
                      style={{
                        fontSize: 12,
                        color: "#6B7280",
                        margin: "4px 0 0",
                      }}
                    >
                      📝 {selected.notes}
                    </p>
                  )}
                </div>

                {/* Status badges */}
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    marginBottom: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <StatusBadge status={selected.status} />
                  <PayBadge status={selected.paymentStatus} />
                </div>

                {updateMsg && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: 7,
                      marginBottom: 12,
                      fontSize: 12,
                      fontWeight: 600,
                      background: updateMsg.startsWith("✅")
                        ? "#ECFDF5"
                        : "#FEE2E2",
                      color: updateMsg.startsWith("✅") ? "#065F46" : "#B91C1C",
                    }}
                  >
                    {updateMsg}
                  </div>
                )}

                {/* Update status */}
                {selected.status !== "DELIVERED" &&
                  selected.status !== "CANCELLED" && (
                    <div>
                      <p
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#374151",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          margin: "0 0 8px",
                        }}
                      >
                        Update Status
                      </p>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        {STATUS_OPTIONS.filter(
                          (s) => s !== selected.status,
                        ).map((s) => (
                          <button
                            key={s}
                            onClick={() => updateStatus(selected.id, s)}
                            disabled={updating}
                            style={{
                              padding: "8px 12px",
                              background: "#F3F7F4",
                              border: "1px solid #E2EBE6",
                              borderRadius: 7,
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                              textAlign: "left",
                              color: "#374151",
                              opacity: updating ? 0.6 : 1,
                            }}
                          >
                            → {s.replace(/_/g, " ")}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {(selected.status === "DELIVERED" ||
                  selected.status === "CANCELLED") && (
                  <div
                    style={{
                      background: "#F3F7F4",
                      borderRadius: 8,
                      padding: "10px 14px",
                      textAlign: "center",
                    }}
                  >
                    <p style={{ fontSize: 13, color: "#6B7280", margin: 0 }}>
                      Order is {selected.status.toLowerCase()}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
