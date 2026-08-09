"use client";

import { useState } from "react";

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handlePay() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/initiate-pay", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || "Could not start payment");
      }

      // data.link is a Fapshi-hosted checkout page. Send the user there.
      window.location.href = data.link;
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <div className="card">
        <div className="card__top">
          <EnvBadge />
          <h1 className="title">Fapshi test checkout</h1>
          <p className="subtitle">
            One button, one fixed amount. Confirms the Fapshi payment link,
            redirect, and webhook are all wired correctly.
          </p>

          <div className="amount-row">
            <span className="amount-row__label">Amount due</span>
            <span className="amount-row__value">129 XAF</span>
          </div>

          <Ledger active="created" />
        </div>

        <div className="card__bottom">
          {error && <div className="error-box">{error}</div>}

          <button className="btn btn--primary" onClick={handlePay} disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" />
                Starting payment…
              </>
            ) : (
              "Pay 129 XAF with Fapshi"
            )}
          </button>

          <p className="helper-text">
            You&apos;ll be redirected to Fapshi&apos;s hosted checkout to pay
            with Mobile Money or Orange Money, then brought back here.
          </p>
        </div>
      </div>
    </main>
  );
}

function EnvBadge() {
  // Read at build/runtime from the server-configured base URL so this
  // badge always reflects the environment that's ACTUALLY wired up,
  // not a hardcoded guess. NEXT_PUBLIC_ so it's readable client-side.
  const isLive = process.env.NEXT_PUBLIC_FAPSHI_ENV === "live";

  return (
    <span className={`eyebrow ${isLive ? "eyebrow--live" : "eyebrow--sandbox"}`}>
      <span className="eyebrow__dot" />
      {isLive ? "Live · real money" : "Sandbox · test mode"}
    </span>
  );
}

export function Ledger({ active }) {
  const steps = [
    { key: "created", label: "Created" },
    { key: "pending", label: "Pending" },
    { key: "successful", label: "Paid" },
  ];
  const order = ["created", "pending", "successful", "failed", "expired"];
  const activeIndex = order.indexOf(active);

  return (
    <div className="ledger">
      {steps.map((step, i) => {
        const stepIndex = order.indexOf(step.key);
        const isDone = activeIndex > stepIndex && active !== "failed" && active !== "expired";
        const isActive = active === step.key;

        return (
          <div key={step.key} style={{ display: "contents" }}>
            <div
              className={`ledger__step ${isActive ? "ledger__step--active" : ""} ${
                isDone ? "ledger__step--done" : ""
              }`}
            >
              <span className="ledger__dot" />
              <span className="ledger__label">{step.label}</span>
            </div>
            {i < steps.length - 1 && <span className="ledger__line" />}
          </div>
        );
      })}
    </div>
  );
}
