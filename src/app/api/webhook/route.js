import { NextResponse } from "next/server";

// Fapshi calls this URL server-to-server whenever a payment's status
// changes to SUCCESSFUL, FAILED, or EXPIRED. You set this exact URL on
// the Fapshi dashboard under your service's Webhook settings, e.g.
//   https://your-project.vercel.app/api/webhook
//
// Docs: https://docs.fapshi.com/en/api-reference/endpoint/webhook
//
// Security: Fapshi does NOT sign the payload. Instead, it echoes back
// whatever secret string you configured on the dashboard, in an
// "x-wh-secret" header. We compare that to FAPSHI_WEBHOOK_SECRET below.
// If it doesn't match, we reject the request - anyone who doesn't know
// the secret shouldn't be able to fake a "payment succeeded" event.
//
// This is the ONE place in the whole app that should be treated as the
// real source of truth for "did the customer actually pay" - not the
// redirect back to /success, which only tells you the user's browser
// bounced back, not that the money moved.

export async function POST(request) {
  const receivedSecret = request.headers.get("x-wh-secret");
  const expectedSecret = process.env.FAPSHI_WEBHOOK_SECRET;

  if (!expectedSecret) {
    console.error("FAPSHI_WEBHOOK_SECRET is not set - refusing webhook.");
    return NextResponse.json({ message: "Webhook not configured" }, { status: 500 });
  }

  if (receivedSecret !== expectedSecret) {
    console.warn("Webhook rejected: x-wh-secret did not match.");
    return NextResponse.json({ message: "Invalid secret" }, { status: 403 });
  }

  const payload = await request.json().catch(() => null);

  if (!payload) {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  // Payload shape matches the payment-status response:
  // { transId, status, medium, amount, revenue, payerName, email,
  //   externalId, userId, financialTransId, dateInitiated, dateConfirmed, ... }
  const { transId, status, amount, externalId, medium, financialTransId } = payload;

  // This is a TEST app, so we just log it clearly. In a real app, this is
  // where you'd look up `externalId` (or `transId`) in your database and
  // mark that order as paid, ONLY when status === "SUCCESSFUL".
  console.log("Fapshi webhook received:", {
    transId,
    status,
    amount,
    externalId,
    medium,
    financialTransId,
  });

  if (status === "SUCCESSFUL") {
    console.log(`✅ Payment ${transId} confirmed successful (${amount} XAF).`);
  } else if (status === "FAILED") {
    console.log(`❌ Payment ${transId} failed.`);
  } else if (status === "EXPIRED") {
    console.log(`⌛ Payment ${transId} expired (24h link timeout).`);
  }

  // Respond quickly with 200. Fapshi sends this webhook only once per
  // event regardless of your response, so there's nothing to retry, but
  // it still expects a fast 200 rather than a hung connection.
  return NextResponse.json({ received: true });
}

// Fapshi only ever POSTs to this URL. A GET is just useful for you to
// sanity-check, from a browser, that the route exists and is deployed.
export async function GET() {
  return NextResponse.json({
    message: "Fapshi webhook endpoint is live. Fapshi sends POST requests here.",
  });
}
