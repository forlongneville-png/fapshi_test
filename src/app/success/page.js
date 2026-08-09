"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Ledger } from "../page";

// How many times to poll /payment-status, and how far apart. Fapshi caps
// this endpoint at 6 requests/min per transId - 5 tries, 3s apart, stays
// well under that even if something else also polls at the same time.
const MAX_POLLS = 5;
const POLL_INTERVAL_MS = 3000;

function SuccessContent() {
  const searchParams = useSearchParams();
  const transId = searchParams.get("transId");

  const [status, setStatus] = useState(transId ? "loading" : "no-trans-id");
  const [txn, setTxn] = useState(null);
  const [error, setError] = useState(null);
  const pollCount = useRef(0);

  useEffect(() => {
    if (!transId) return;

    let cancelled = false;
    let timer;

    async function poll() {
      pollCount.current += 1;

      try {
        const res = await fetch(`/api/payment-status?transId=${encodeURIComponent(transId)}`);
        const data = await res.json();

        if (cancelled) return;

        if (!res.ok) {
          throw new Error(data?.message || "Could not check payment status");
        }

        setTxn(data);

        const isFinal = ["SUCCESSFUL", "FAILED", "EXPIRED"].includes(data.status);

        if (isFinal) {
          setStatus(data.status.toLowerCase());
          return;
        }

        // Still CREATED or PENDING - keep polling if we have tries left.
        if (pollCount.current < MAX_POLLS) {
          setStatus("polling");
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        } else {
          setStatus("still-pending");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not check payment status");
          setStatus("check-error");
        }
      }
    }

    poll();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [transId]);

  if (status === "no-trans-id") {
    return (
      <StatusCard
        icon="—"
        iconTone="wait"
        title="No transaction found"
        subtitle="This page is meant to be reached via Fapshi's redirect after a payment attempt."
      >
        <Link href="/" className="btn btn--ghost">
          Back to checkout
        </Link>
      </StatusCard>
    );
  }

  if (status === "loading" || status === "polling") {
    return (
      <StatusCard
        icon={<span className="spinner" style={{ borderTopColor: "var(--accent)", borderColor: "var(--accent-soft)" }} />}
        iconTone="wait"
        title="Checking payment status…"
        subtitle="Fapshi is confirming this with the mobile money operator. This usually takes a few seconds."
      >
        <Ledger active="pending" />
        {txn && <TxnDetails txn={txn} />}
      </StatusCard>
    );
  }

  if (status === "check-error") {
    return (
      <StatusCard icon="!" iconTone="bad" title="Couldn't check status" subtitle={error}>
        <Link href="/" className="btn btn--ghost">
          Back to checkout
        </Link>
      </StatusCard>
    );
  }

  if (status === "still-pending") {
    return (
      <StatusCard
        icon="⏳"
        iconTone="wait"
        title="Still pending"
        subtitle="Fapshi hasn't confirmed this yet. If you completed payment, the webhook will still confirm it server-side shortly - check your terminal/logs."
      >
        {txn && <TxnDetails txn={txn} />}
        <Link href="/" className="btn btn--ghost">
          Back to checkout
        </Link>
      </StatusCard>
    );
  }

  if (status === "successful") {
    return (
      <StatusCard icon="✓" iconTone="good" title="Payment successful" subtitle="Your 129 XAF payment went through.">
        <Ledger active="successful" />
        {txn && <TxnDetails txn={txn} />}
        <Link href="/" className="btn btn--ghost">
          Make another test payment
        </Link>
      </StatusCard>
    );
  }

  if (status === "failed") {
    return (
      <StatusCard icon="✕" iconTone="bad" title="Payment failed" subtitle="The payment attempt didn't go through on the operator's side.">
        {txn && <TxnDetails txn={txn} />}
        <Link href="/" className="btn btn--ghost">
          Try again
        </Link>
      </StatusCard>
    );
  }

  if (status === "expired") {
    return (
      <StatusCard icon="⌛" iconTone="wait" title="Link expired" subtitle="This payment link is more than 24 hours old and can no longer be used.">
        {txn && <TxnDetails txn={txn} />}
        <Link href="/" className="btn btn--ghost">
          Start a new payment
        </Link>
      </StatusCard>
    );
  }

  return null;
}

function StatusCard({ icon, iconTone, title, subtitle, children }) {
  return (
    <main className="page">
      <div className="card">
        <div className="card__top" style={{ paddingBottom: 24 }}>
          <div className={`status-icon status-icon--${iconTone}`}>{icon}</div>
          <p className="status-title">{title}</p>
          <p className="status-subtitle">{subtitle}</p>
          {children}
        </div>
      </div>
    </main>
  );
}

function TxnDetails({ txn }) {
  return (
    <div className="detail-list">
      <Row label="Status">
        <StatusBadge status={txn.status} />
      </Row>
      <Row label="Transaction ID" value={txn.transId} />
      {txn.amount != null && <Row label="Amount" value={`${txn.amount} XAF`} />}
      {txn.medium && <Row label="Medium" value={txn.medium} />}
      {txn.financialTransId && <Row label="Operator ref" value={txn.financialTransId} />}
    </div>
  );
}

function Row({ label, value, children }) {
  return (
    <div className="detail-row">
      <span className="detail-row__label">{label}</span>
      <span className="detail-row__value">{children ?? value}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  const tone =
    status === "SUCCESSFUL" ? "good" : status === "FAILED" ? "bad" : "wait";
  return <span className={`badge badge--${tone}`}>{status}</span>;
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SuccessContent />
    </Suspense>
  );
}

function LoadingFallback() {
  return (
    <main className="page">
      <div className="card">
        <div className="card__top" style={{ paddingBottom: 24 }}>
          <div className="status-icon status-icon--wait">
            <span
              className="spinner"
              style={{ borderTopColor: "var(--accent)", borderColor: "var(--accent-soft)" }}
            />
          </div>
          <p className="status-title">Loading…</p>
          <p className="status-subtitle">Checking your payment.</p>
        </div>
      </div>
    </main>
  );
}
