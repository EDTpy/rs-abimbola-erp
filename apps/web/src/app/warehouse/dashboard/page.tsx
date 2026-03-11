"use client";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";

export default function WarehouseDashboard() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "WAREHOUSE") router.push("/login");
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
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #E2EBE6",
          padding: "0 28px",
          height: 56,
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
              fontSize: 16,
            }}
          >
            📦
          </div>
          <div>
            <p style={{ fontWeight: 800, fontSize: 15, margin: 0 }}>
              RS Abimbola Enterprise
            </p>
            <p style={{ fontSize: 11, color: "#6B7280", margin: 0 }}>
              Warehouse Operations
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{user.name}</span>
          <span
            style={{
              fontSize: 11,
              background: "#FEF3C7",
              color: "#92400E",
              padding: "2px 10px",
              borderRadius: 20,
              fontWeight: 700,
            }}
          >
            WAREHOUSE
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

      <div style={{ padding: "32px 28px" }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>
          Good day, {user.name.split(" ")[0]} 👋
        </h1>
        <p style={{ color: "#6B7280", marginBottom: 28, fontSize: 14 }}>
          Warehouse Operations Dashboard
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,1fr)",
            gap: 14,
            maxWidth: 700,
          }}
        >
          {[
            {
              icon: "📥",
              label: "Goods Receiving",
              desc: "Log new stock arriving from suppliers",
              path: "/warehouse/inventory",
              color: "#1B4D35",
              bg: "#EAF3ED",
            },
            {
              icon: "📋",
              label: "Pick & Pack Lists",
              desc: "View orders ready for picking",
              path: "#",
              color: "#1D4ED8",
              bg: "#EFF6FF",
            },
            {
              icon: "🚛",
              label: "Loading Checklist",
              desc: "Verify truck loads before dispatch",
              path: "#",
              color: "#6D28D9",
              bg: "#F5F3FF",
            },
            {
              icon: "🔢",
              label: "Stock Count",
              desc: "Audit physical vs system inventory",
              path: "#",
              color: "#D97706",
              bg: "#FEF3C7",
            },
          ].map((c) => (
            <div
              key={c.label}
              onClick={() => router.push(c.path)}
              style={{
                background: "#fff",
                border: "1px solid #E2EBE6",
                borderRadius: 12,
                padding: 22,
                cursor: "pointer",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.boxShadow =
                  "0 4px 16px rgba(0,0,0,0.08)")
              }
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  background: c.bg,
                  borderRadius: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  marginBottom: 12,
                }}
              >
                {c.icon}
              </div>
              <p style={{ fontWeight: 800, fontSize: 15, margin: "0 0 4px" }}>
                {c.label}
              </p>
              <p style={{ fontSize: 13, color: "#6B7280", margin: 0 }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 24,
            background: "#EAF3ED",
            border: "1px solid #C4DDD0",
            borderRadius: 10,
            padding: "14px 18px",
            maxWidth: 700,
          }}
        >
          <p
            style={{
              fontSize: 13,
              color: "#1B4D35",
              fontWeight: 600,
              margin: 0,
            }}
          >
            💡 Pick & Pack, Loading Checklist and Stock Count are being built in
            Phase 2. Goods Receiving is live — click it to access inventory.
          </p>
        </div>
      </div>
    </div>
  );
}
