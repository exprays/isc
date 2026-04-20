"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--isc-canvas)",
    }}>
      <form onSubmit={handleSignIn} style={{
        background: "var(--isc-surface)",
        border: "1px solid var(--isc-sage)",
        padding: "2.5rem",
        width: "100%",
        maxWidth: "400px",
      }}>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "1.25rem",
          color: "var(--isc-dark-sage)",
          marginBottom: "2rem",
          letterSpacing: "-0.02em",
        }}>
          ISC / sign-in
        </h1>
        {error && (
          <p style={{ color: "var(--isc-alert)", fontSize: "0.875rem", marginBottom: "1rem" }}>
            {error}
          </p>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <input
            type="email"
            placeholder="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              padding: "0.75rem",
              border: "1px solid var(--isc-sage)",
              background: "var(--isc-canvas)",
              fontFamily: "var(--font-display)",
              fontSize: "0.875rem",
              outline: "none",
            }}
          />
          <input
            type="password"
            placeholder="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              padding: "0.75rem",
              border: "1px solid var(--isc-sage)",
              background: "var(--isc-canvas)",
              fontFamily: "var(--font-display)",
              fontSize: "0.875rem",
              outline: "none",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.75rem",
              background: "var(--isc-dark-sage)",
              color: "var(--isc-sage)",
              fontFamily: "var(--font-display)",
              fontSize: "0.875rem",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: "0.05em",
            }}
          >
            {loading ? "signing in..." : "sign_in()"}
          </button>
        </div>
        <p style={{ marginTop: "1.5rem", fontSize: "0.8rem", fontFamily: "var(--font-display)" }}>
          no account?{" "}
          <a href="/sign-up" style={{ color: "var(--isc-dark-sage)" }}>sign-up →</a>
        </p>
      </form>
    </main>
  );
}
