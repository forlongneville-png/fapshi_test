// Thin wrapper around the Fapshi REST API.
//
// Docs used to build this file:
//   https://docs.fapshi.com/en/api-reference/endpoint/initiate-pay
//   https://docs.fapshi.com/en/api-reference/endpoint/payment-status
//   https://docs.fapshi.com/en/api-reference/preliminary-knowledge/environment
//
// Auth: every request needs `apiuser` and `apikey` headers (not query params,
// not bearer tokens). Which environment you hit (sandbox vs live) is decided
// entirely by FAPSHI_BASE_URL + which apiuser/apikey pair you set - see
// .env.example.

function getConfig() {
  const baseUrl = process.env.FAPSHI_BASE_URL;
  const apiUser = process.env.FAPSHI_API_USER;
  const apiKey = process.env.FAPSHI_API_KEY;

  if (!baseUrl || !apiUser || !apiKey) {
    throw new Error(
      "Fapshi is not configured. Set FAPSHI_BASE_URL, FAPSHI_API_USER, and FAPSHI_API_KEY in your environment (see .env.example)."
    );
  }

  return { baseUrl, apiUser, apiKey };
}

function authHeaders() {
  const { apiUser, apiKey } = getConfig();
  return {
    "Content-Type": "application/json",
    apiuser: apiUser,
    apikey: apiKey,
  };
}

/**
 * POST /initiate-pay
 * Creates a hosted checkout link. User is redirected there to pay.
 * Returns { message, link, transId, dateInitiated } on success.
 */
export async function initiatePay({ amount, redirectUrl, externalId, message }) {
  const { baseUrl } = getConfig();

  const res = await fetch(`${baseUrl}/initiate-pay`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      amount,
      redirectUrl,
      externalId,
      message,
    }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message || `Fapshi initiate-pay failed (HTTP ${res.status})`);
  }

  return data;
}

/**
 * GET /payment-status/:transId
 * Fapshi rate-limits this to 6 requests/min per transId (429 if exceeded).
 * Used here only as a one-shot "friendly check" on the success page -
 * the webhook is the source of truth for actually crediting a payment.
 */
export async function getPaymentStatus(transId) {
  const { baseUrl } = getConfig();

  const res = await fetch(`${baseUrl}/payment-status/${encodeURIComponent(transId)}`, {
    method: "GET",
    headers: authHeaders(),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message || `Fapshi payment-status failed (HTTP ${res.status})`);
  }

  return data;
}
