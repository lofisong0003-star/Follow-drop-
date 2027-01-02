"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const supabase = getBrowserSupabase();

    if (mode === "signup") {
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      if (signUpErr) {
        setError(signUpErr.message);
      } else if (data?.session) {
        router.push("/dashboard");
      } else {
        setMessage("Account ban gaya! Apna email check karke verify karo, phir login karo.");
      }
    } else {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr) {
        setError(signInErr.message);
      } else {
        router.push("/dashboard");
      }
    }

    setLoading(false);
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.brand}>FollowDrop</div>
        <h1 style={styles.title}>
          {mode === "login" ? "Welcome back" : "Create your free account"}
        </h1>
        <p style={styles.subtitle}>
          {mode === "login"
            ? "Apne Reels ka Auto-DM dashboard manage karo."
            : "Sign up par 3 free Reel automation credits milenge!"}
        </p>

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Your Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              style={styles.input}
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={styles.input}
          />

          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            style={styles.input}
          />

          {error && <div style={styles.error}>{error}</div>}
          {message && <div style={styles.success}>{message}</div>}

          <button type="submit" disabled={loading} style={styles.button}>
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Login"
              : "Sign Up Free"}
          </button>
        </form>

        <p style={styles.switchText}>
          {mode === "login" ? "Naye ho?" : "Pehle se account hai?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
              setMessage("");
            }}
            style={styles.linkBtn}
          >
            {mode === "login" ? "Free Sign Up karo" : "Login karo"}
          </button>
        </p>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    background: "#0b0f19",
    color: "#f8fafc",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "400px",
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: "16px",
    padding: "28px 24px",
  },
  brand: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#38bdf8",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    marginBottom: "8px",
  },
  title: {
    fontSize: "24px",
    fontWeight: "700",
    margin: "0 0 6px",
  },
  subtitle: {
    fontSize: "14px",
    color: "#94a3b8",
    margin: "0 0 22px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  input: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "10px",
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#f8fafc",
    fontSize: "15px",
    boxSizing: "border-box",
  },
  button: {
    marginTop: "6px",
    padding: "12px",
    borderRadius: "10px",
    border: "none",
    background: "#38bdf8",
    color: "#0b0f19",
    fontWeight: "700",
    fontSize: "15px",
    cursor: "pointer",
  },
  error: {
    fontSize: "13px",
    color: "#fca5a5",
    background: "rgba(239,68,68,0.12)",
    padding: "10px",
    borderRadius: "8px",
  },
  success: {
    fontSize: "13px",
    color: "#86efac",
    background: "rgba(34,197,94,0.12)",
    padding: "10px",
    borderRadius: "8px",
  },
  switchText: {
    marginTop: "18px",
    textAlign: "center",
    fontSize: "14px",
    color: "#94a3b8",
  },
  linkBtn: {
    background: "none",
    border: "none",
    color: "#38bdf8",
    fontWeight: "600",
    cursor: "pointer",
    padding: 0,
  },
};
