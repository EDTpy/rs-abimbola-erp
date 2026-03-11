"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    try {
      const redirectTo = await login(email, password);
      router.push(redirectTo);
    } catch {}
  };

  const demos = [
    ["Admin", "admin@rsabimbola.com", "Admin@1234"],
    ["Warehouse", "warehouse@rsabimbola.com", "Warehouse@1234"],
    ["Driver", "driver1@rsabimbola.com", "Driver@1234"],
    ["Customer", "customer1@rsabimbola.com", "Customer@1234"],
  ];

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg,#0F2318 0%,#1B4D35 50%,#2A6B4A 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        fontFamily: "'DM Sans',sans-serif",
      }}
    >
      <style suppressHydrationWarning>{`
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
  *{box-sizing:border-box}
  input{width:100%;padding:10px 14px;border:1px solid #E5E7EB;border-radius:8px;font-size:14px;color:#111827;background:#F9FAFB;font-family:inherit}
  input:focus{outline:none;border-color:#2A6B4A;box-shadow:0 0 0 3px rgba(42,107,74,0.15)}
  @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
`}</style>

      <div style={{ width: "100%", maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div
            style={{
              width: 52,
              height: 52,
              background: "rgba(255,255,255,0.15)",
              borderRadius: 13,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#86efac"
              strokeWidth="2"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <h1
            style={{
              color: "#f0fdf4",
              fontSize: 21,
              fontWeight: 800,
              margin: "0 0 4px",
            }}
          >
            RS Abimbola Nig. Enterprises
          </h1>
          <p
            style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, margin: 0 }}
          >
            ERP & Fleet Management System
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: "#fff",
            borderRadius: 16,
            padding: "32px 28px 24px",
            boxShadow: "0 24px 64px rgba(0,0,0,0.3)",
          }}
        >
          <h2
            style={{
              fontSize: 19,
              fontWeight: 800,
              color: "#111827",
              margin: "0 0 4px",
            }}
          >
            Sign in to your account
          </h2>
          <p style={{ fontSize: 13, color: "#6B7280", margin: "0 0 22px" }}>
            Enter your credentials to continue
          </p>

          {error && (
            <div
              style={{
                background: "#FEE2E2",
                border: "1px solid #FECACA",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 16,
                fontSize: 13,
                color: "#B91C1C",
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#374151",
                  marginBottom: 5,
                }}
              >
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@rsabimbola.com"
                required
              />
            </div>
            <div style={{ marginBottom: 22 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#374151",
                  marginBottom: 5,
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#9CA3AF",
                    padding: 0,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: "100%",
                padding: 11,
                background: "#1B4D35",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                opacity: isLoading ? 0.75 : 1,
              }}
            >
              {isLoading ? (
                <>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    style={{ animation: "spin 0.8s linear infinite" }}
                  >
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  Signing in…
                </>
              ) : (
                "Sign In →"
              )}
            </button>
          </form>

          {/* Demo accounts */}
          <div
            style={{
              marginTop: 22,
              background: "#EAF3ED",
              borderRadius: 8,
              padding: "12px 14px",
              border: "1px solid #C4DDD0",
            }}
          >
            <p
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "#1B4D35",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              Demo Accounts — Click to fill
            </p>
            {demos.map(([role, em, pw]) => (
              <div
                key={role}
                onClick={() => {
                  setEmail(em);
                  setPassword(pw);
                }}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "5px 0",
                  borderBottom: "1px solid #C4DDD0",
                  cursor: "pointer",
                }}
              >
                <span
                  style={{ fontSize: 12, fontWeight: 700, color: "#1B4D35" }}
                >
                  {role}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    color: "#6B7280",
                    fontFamily: "monospace",
                  }}
                >
                  {em}
                </span>
              </div>
            ))}
          </div>
        </div>
        <p
          style={{
            textAlign: "center",
            color: "rgba(255,255,255,0.25)",
            fontSize: 11,
            marginTop: 18,
          }}
        >
          © 2025 RS Abimbola Enterprise
        </p>
      </div>
    </main>
  );
}
