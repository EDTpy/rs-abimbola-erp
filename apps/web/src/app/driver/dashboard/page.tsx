"use client";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import { useRouter } from "next/navigation";

export default function DriverDashboard() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== "DRIVER") router.push("/login");
  }, [hydrated, user]);

  if (!hydrated || !user)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F2318",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 40,
              height: 40,
              border: "3px solid #1B4D35",
              borderTopColor: "#86efac",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 14 }}>
            Loading…
          </p>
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
        background: "#0F2318",
        fontFamily: "'DM Sans',sans-serif",
        color: "white",
      }}
    >
      <style>
        {
          "@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap)"
        }
      </style>
      <div
        style={{
          background: "rgba(255,255,255,0.05)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          padding: "0 24px",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 22 }}>🚛</span>
          <p
            style={{
              fontWeight: 800,
              fontSize: 15,
              margin: 0,
              color: "#f0fdf4",
            }}
          >
            RS Abimbola Driver
          </p>
        </div>
        <button
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          style={{
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 8,
            padding: "6px 14px",
            cursor: "pointer",
            fontSize: 13,
            color: "rgba(255,255,255,0.7)",
          }}
        >
          Sign Out
        </button>
      </div>

      <div style={{ padding: "32px 24px" }}>
        <h1
          style={{
            fontSize: 24,
            fontWeight: 800,
            marginBottom: 4,
            color: "#f0fdf4",
          }}
        >
          Hey, {user.name.split(" ")[0]}! 🙌
        </h1>
        <p
          style={{
            color: "rgba(255,255,255,0.5)",
            marginBottom: 28,
            fontSize: 14,
          }}
        >
          Driver Operations Portal
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,1fr)",
            gap: 12,
            maxWidth: 500,
          }}
        >
          {[
            {
              icon: "📋",
              label: "My Deliveries",
              desc: "View your delivery manifest for today",
              color: "#86efac",
            },
            {
              icon: "📍",
              label: "Navigation",
              desc: "Get route directions to next delivery",
              color: "#93c5fd",
            },
            {
              icon: "📸",
              label: "Proof of Delivery",
              desc: "Capture photo or signature on delivery",
              color: "#fcd34d",
            },
            {
              icon: "⚡",
              label: "GPS Status",
              desc: "Your location syncing automatically",
              color: "#f9a8d4",
            },
          ].map((c) => (
            <div
              key={c.label}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                padding: 20,
                cursor: "pointer",
              }}
            >
              <p style={{ fontSize: 28, margin: "0 0 10px" }}>{c.icon}</p>
              <p
                style={{
                  fontWeight: 800,
                  fontSize: 14,
                  margin: "0 0 4px",
                  color: c.color,
                }}
              >
                {c.label}
              </p>
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.45)",
                  margin: 0,
                  lineHeight: 1.4,
                }}
              >
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 24,
            background: "rgba(134,239,172,0.08)",
            border: "1px solid rgba(134,239,172,0.2)",
            borderRadius: 10,
            padding: "14px 18px",
            maxWidth: 500,
          }}
        >
          <p
            style={{
              fontSize: 13,
              color: "#86efac",
              fontWeight: 600,
              margin: 0,
            }}
          >
            📱 Full driver mobile app with live GPS and POD capture coming in
            Phase 4.
          </p>
        </div>
      </div>
    </div>
  );
}
