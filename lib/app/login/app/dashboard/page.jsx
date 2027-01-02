"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "../../lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [igAccount, setIgAccount] = useState(null);
  const [automations, setAutomations] = useState([]);
  const [site, setSite] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState("");

  useEffect(() => {
    async function load() {
      const supabase = getBrowserSupabase();
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        router.push("/login");
        return;
      }
      setUser(authData.user);

      const [profRes, igRes, autoRes, siteRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", authData.user.id).maybeSingle(),
        supabase.from("ig_accounts").select("ig_account_id, username, is_connected, token_expires_at, last_error").eq("user_id", authData.user.id).maybeSingle(),
        supabase.from("automations").select("*").eq("user_id", authData.user.id).order("created_at", { ascending: false }),
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      setProfile(profRes.data || { credits: 0, email: authData.user.email });
      setIgAccount(igRes.data || null);
      setAutomations(autoRes.data || []);
      setSite(siteRes.data || null);
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleLogout() {
    const supabase = getBrowserSupabase();
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function handlePromo(e) {
    e.preventDefault();
    setPromoMsg("Checking...");
    const res = await fetch("/api/promo/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoCode.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.ok) {
      setPromoMsg(`+${data.added} free credits add ho gaye!`);
      setProfile((prev) => ({ ...prev, credits: (prev?.credits || 0) + data.added }));
      setPromoCode("");
    } else {
      setPromoMsg(data.error || "Code invalid ya expire ho gaya hai.");
    }
  }

  if (loading) {
    return (
      <main style={styles.page}>
        <div style={styles.container}>Loading FollowDrop...</div>
      </main>
    );
  }

  const totalComments = automations.reduce((s, a) => s + (a.total_comments || 0), 0);
  const totalFollows = automations.reduce((s, a) => s + (a.total_follows_verified || 0), 0);
  const totalDms = automations.reduce((s, a) => s + (a.total_dms_sent || 0), 0);

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        {site?.festival_banner_active && site?.festival_banner_text && (
          <div style={styles.banner}>{site.festival_banner_text}</div>
        )}

        <header style={styles.header}>
          <div>
            <div style={styles.brand}>FollowDrop</div>
            <div style={styles.sub}>{profile?.email || user?.email}</div>
          </div>
          <div style={styles.headerRight}>
            <span style={styles.creditBadge}>
              {profile?.credits ?? 0} Credits
            </span>
            <button onClick={handleLogout} style={styles.ghostBtn}>
              Logout
            </button>
          </div>
        </header>

        {(profile?.credits ?? 0) < 1 && (
          <div style={styles.alert}>
            Credits khatam ho gaye hain! Nayi reel automation lagane ke liye credits kharido ya promo code use karo.
          </div>
        )}

        <section style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statNum}>{automations.length}</div>
            <div style={styles.statLabel}>Active Reels</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statNum}>{totalComments}</div>
            <div style={styles.statLabel}>Comments</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statNum}>{totalFollows}</div>
            <div style={styles.statLabel}>Follows Verified</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statNum}>{totalDms}</div>
            <div style={styles.statLabel}>Links Sent</div>
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Instagram Account</h2>
          {igAccount?.is_connected ? (
            <div style={styles.rowBetween}>
              <div>
                <div style={{ fontWeight: 700 }}>@{igAccount.username}</div>
                <div style={styles.muted}>Connected & Ready</div>
              </div>
              <span style={styles.okPill}>Live</span>
            </div>
          ) : (
            <div style={styles.rowBetween}>
              <div style={styles.muted}>Abhi Instagram account connected nahi hai.</div>
              <button
                style={styles.primaryBtn}
                onClick={() => alert("Instagram OAuth agle step mein connect kar rahe hain!")}
              >
                Connect Instagram
              </button>
            </div>
          )}
        </section>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>My Reel Automations (1 Reel = 1 Credit)</h2>
          {automations.length === 0 ? (
            <p style={styles.muted}>
              Abhi koi reel automation nahi hai. Instagram connect hote hi yahan se har reel ka keyword aur link set kar paoge (edit hamesha free!).
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {automations.map((a) => (
                <div key={a.id} style={styles.autoItem}>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      Keyword: {a.keyword}
                    </div>
                    <div style={styles.muted}>{a.link_url}</div>
                  </div>
                  <span style={styles.okPill}>{a.total_dms_sent} sent</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={styles.card}>
          <h2 style={styles.cardTitle}>Have a Promo / Festival Code?</h2>
          <form onSubmit={handlePromo} style={styles.promoForm}>
            <input
              type="text"
              placeholder="Enter code (e.g. LAUNCH2027)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              style={styles.input}
              required
            />
            <button type="submit" style={styles.primaryBtn}>
              Redeem
            </button>
          </form>
          {promoMsg && <div style={{ ...styles.muted, marginTop: 8 }}>{promoMsg}</div>}
        </section>

        <footer style={styles.footer}>
          <div>
            Developed by <strong>{site?.developer_name || "Sahil"}</strong>
          </div>
          <div style={{ marginTop: 4 }}>
            Instagram: <strong>{site?.instagram_handle || "@sahil_ro_c"}</strong>
            {site?.business_email && (
              <>
                {" "} | Collab: <strong>{site.business_email}</strong>
              </>
            )}
          </div>
        </footer>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#0b0f19",
    color: "#f8fafc",
    padding: "16px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  container: {
    maxWidth: "820px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  banner: {
    background: "linear-gradient(90deg, #0ea5e9, #6366f1)",
    color: "#fff",
    padding: "10px 14px",
    borderRadius: "10px",
    textAlign: "center",
    fontWeight: 600,
    fontSize: "14px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    padding: "8px 0",
  },
  headerRight: { display: "flex", alignItems: "center", gap: "8px" },
  brand: { fontSize: "20px", fontWeight: 800, color: "#38bdf8" },
  sub: { fontSize: "12px", color: "#94a3b8" },
  creditBadge: {
    background: "rgba(56,189,248,0.15)",
    color: "#38bdf8",
    padding: "6px 12px",
    borderRadius: "999px",
    fontWeight: 700,
    fontSize: "13px",
  },
  ghostBtn: {
    background: "transparent",
    border: "1px solid #334155",
    color: "#e2e8f0",
    padding: "6px 12px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "13px",
  },
  alert: {
    background: "rgba(239,68,68,0.15)",
    border: "1px solid rgba(239,68,68,0.4)",
    color: "#fca5a5",
    padding: "12px",
    borderRadius: "10px",
    fontSize: "14px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: "10px",
  },
  statCard: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: "12px",
    padding: "14px",
  },
  statNum: { fontSize: "22px", fontWeight: 800 },
  statLabel: { fontSize: "12px", color: "#94a3b8", marginTop: "2px" },
  card: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: "14px",
    padding: "18px",
  },
  cardTitle: { fontSize: "16px", fontWeight: 700, margin: "0 0 12px" },
  rowBetween: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  muted: { fontSize: "13px", color: "#94a3b8" },
  okPill: {
    background: "rgba(34,197,94,0.15)",
    color: "#86efac",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: 600,
  },
  primaryBtn: {
    background: "#38bdf8",
    color: "#0b0f19",
    border: "none",
    padding: "9px 14px",
    borderRadius: "8px",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: "13px",
  },
  autoItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#0f172a",
    border: "1px solid #1f2937",
    padding: "12px",
    borderRadius: "10px",
  },
  promoForm: { display: "flex", gap: "8px" },
  input: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: "8px",
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#f8fafc",
    fontSize: "14px",
  },
  footer: {
    marginTop: "12px",
    padding: "16px 0",
    borderTop: "1px solid #1f2937",
    textAlign: "center",
    fontSize: "12px",
    color: "#94a3b8",
  },
};
