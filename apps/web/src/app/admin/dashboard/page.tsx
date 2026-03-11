"use client";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";

export default function AdminDashboard() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "ADMIN") router.push("/login");
  }, [hydrated, user]);

  if (!hydrated || !user)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F3F7F4",
          fontFamily: "'DM Sans',sans-serif",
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
          "@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap)"
        }
      </style>

      {/* Topbar */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #E2EBE6",
          padding: "0 32px",
          height: 58,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              background: "#1B4D35",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#86efac"
              strokeWidth="2"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 16 }}>
            RS Abimbola Enterprise
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</span>
          <span
            style={{
              fontSize: 11,
              background: "#EAF3ED",
              color: "#1B4D35",
              padding: "2px 10px",
              borderRadius: 20,
              fontWeight: 700,
            }}
          >
            ADMIN
          </span>
          <button
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            style={{
              background: "none",
              border: "1px solid #E2EBE6",
              borderRadius: 8,
              padding: "6px 14px",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: "36px 32px" }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 4 }}>
          Welcome back, {user.name.split(" ")[0]} 👋
        </h1>
        <p style={{ color: "#6B7280", marginBottom: 32, fontSize: 14 }}>
          RS Abimbola Enterprise — Admin Command Center
        </p>

        {/* Quick nav cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 14,
            maxWidth: 860,
            marginBottom: 32,
          }}
        >
          {[
            {
              icon: "📦",
              label: "Inventory",
              path: "/admin/inventory",
              desc: "47 products · 7 categories",
              color: "#1B4D35",
              bg: "#EAF3ED",
            },
            {
              icon: "🧾",
              label: "Orders",
              path: "/admin/orders",
              desc: "Coming in Phase 3",
              color: "#1D4ED8",
              bg: "#EFF6FF",
            },
            {
              icon: "🚛",
              label: "Fleet & GPS",
              path: "/admin/fleet",
              desc: "5 trucks · Coming Phase 4",
              color: "#6D28D9",
              bg: "#F5F3FF",
            },
            {
              icon: "👥",
              label: "Staff",
              path: "/admin/staff",
              desc: "8 users · 3 roles",
              color: "#D97706",
              bg: "#FEF3C7",
            },
            {
              icon: "📊",
              label: "Reports",
              path: "/admin/reports",
              desc: "Coming in Phase 5",
              color: "#059669",
              bg: "#ECFDF5",
            },
            {
              icon: "⚙️",
              label: "Settings",
              path: "/admin/settings",
              desc: "System configuration",
              color: "#6B7280",
              bg: "#F3F4F6",
            },
          ].map((c) => (
            <div
              key={c.label}
              onClick={() => router.push(c.path)}
              style={{
                background: "#fff",
                border: "1px solid #E2EBE6",
                borderRadius: 12,
                padding: 20,
                cursor: "pointer",
                transition: "box-shadow 0.15s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.boxShadow =
                  "0 4px 16px rgba(0,0,0,0.08)")
              }
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  background: c.bg,
                  borderRadius: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                  marginBottom: 12,
                }}
              >
                {c.icon}
              </div>
              <p
                style={{
                  fontWeight: 800,
                  fontSize: 15,
                  margin: "0 0 4px",
                  color: "#111827",
                }}
              >
                {c.label}
              </p>
              <p style={{ fontSize: 12, color: "#6B7280", margin: 0 }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Phase status */}
        <div style={{ maxWidth: 860 }}>
          <h2
            style={{
              fontSize: 16,
              fontWeight: 800,
              marginBottom: 14,
              color: "#111827",
            }}
          >
            Project Phases
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5,1fr)",
              gap: 10,
            }}
          >
            {[
              {
                phase: "Phase 1",
                title: "Foundation & Auth",
                status: "✅ Complete",
                color: "#10B981",
                bg: "#ECFDF5",
              },
              {
                phase: "Phase 2",
                title: "Inventory & Warehouse",
                status: "🔨 Building",
                color: "#F59E0B",
                bg: "#FFFBEB",
              },
              {
                phase: "Phase 3",
                title: "Customer Portal",
                status: "⏳ Pending",
                color: "#9CA3AF",
                bg: "#F9FAFB",
              },
              {
                phase: "Phase 4",
                title: "Fleet & Driver App",
                status: "⏳ Pending",
                color: "#9CA3AF",
                bg: "#F9FAFB",
              },
              {
                phase: "Phase 5",
                title: "Analytics & Launch",
                status: "⏳ Pending",
                color: "#9CA3AF",
                bg: "#F9FAFB",
              },
            ].map((p) => (
              <div
                key={p.phase}
                style={{
                  background: "#fff",
                  border: "1px solid #E2EBE6",
                  borderRadius: 10,
                  padding: 16,
                  borderTop: `3px solid ${p.color}`,
                }}
              >
                <p
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#6B7280",
                    textTransform: "uppercase",
                    letterSpacing: "0.07em",
                    margin: "0 0 6px",
                  }}
                >
                  {p.phase}
                </p>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    margin: "0 0 8px",
                    color: "#111827",
                    lineHeight: 1.3,
                  }}
                >
                  {p.title}
                </p>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: p.bg,
                    color: p.color,
                    padding: "2px 8px",
                    borderRadius: 20,
                  }}
                >
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
