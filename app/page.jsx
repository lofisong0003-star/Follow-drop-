"use client";
import { useState } from "react";

export default function Home() {
  const [keyword, setKeyword] = useState("");
  const [dmText, setDmText] = useState("");
  const [link, setLink] = useState("");
  const [rules, setRules] = useState([
    {
      id: 1,
      keyword: "LINK",
      dmText: "Thanks for following! Ye raha aapka link:",
      link: "https://followdrop.vercel.app",
    },
  ]);

  function addRule(e) {
    e.preventDefault();
    if (!keyword.trim() || !dmText.trim()) return;
    setRules([
      {
        id: Date.now(),
        keyword: keyword.trim().toUpperCase(),
        dmText: dmText.trim(),
        link: link.trim(),
      },
      ...rules,
    ]);
    setKeyword("");
    setDmText("");
    setLink("");
  }

  function removeRule(id) {
    setRules(rules.filter((r) => r.id !== id));
  }

  return (
    <main className="wrap">
      <nav className="nav">
        <div className="logo">
          Follow<span>Drop</span>
        </div>
        <span className="badge">Beta · Free</span>
      </nav>

      <section className="hero">
        <h1>Comment → Follow Check → Auto DM.</h1>
        <p>
          Apni Instagram reel par keyword set karo. Jo follow karke comment
          karega, use promised message aur link automatic DM ho jayega.
        </p>
      </section>

      <section className="card">
        <h2>Naya Automation Rule Banao</h2>
        <form onSubmit={addRule}>
          <label>Comment Keyword (jaise: LINK, PDF, GUIDE)</label>
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="LINK"
            required
          />
          <label>DM Message</label>
          <textarea
            rows={2}
            value={dmText}
            onChange={(e) => setDmText(e.target.value)}
            placeholder="Thanks for following! Ye raha aapka link:"
            required
          />
          <label>Link (optional)</label>
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://example.com"
          />
          <button className="btn" type="submit">
            + Rule Save Karo
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Active Rules ({rules.length})</h2>
        {rules.map((r) => (
          <div className="rule" key={r.id}>
            <div>
              <div className="kw">#{r.keyword}</div>
              <div>{r.dmText}</div>
              {r.link && <div className="muted">{r.link}</div>}
            </div>
            <button className="del" onClick={() => removeRule(r.id)}>
              Delete
            </button>
          </div>
        ))}
      </section>
    </main>
  );
}
