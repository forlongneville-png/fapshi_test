import { NextResponse } from "next/server";
import { initiatePay } from "@/lib/fapshi";

// The amount is fixed server-side on purpose. The client never sends a
// price - it just clicks "Pay", and this route decides how much that
// means. That way nobody can open devtools and pay 1 XAF instead of 129.
const AMOUNT_XAF = Number(process.env.PAYMENT_AMOUNT_XAF || 129);

export async function POST() {
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // A simple order id so you can see, in the Fapshi dashboard's
    // transaction list, which of your own test attempts this was.
    const externalId = `test-${Date.now()}`;

    const result = await initiatePay({
      amount: AMOUNT_XAF,
      redirectUrl: `${appUrl}/success`,
      externalId,
      message: "Fapshi test app payment",
    });

    // result: { message, link, transId, dateInitiated }
    return NextResponse.json(result);
  } catch (err) {
    console.error("initiate-pay error:", err);
    return NextResponse.json(
      { message: err.message || "Failed to start payment" },
      { status: 500 }
    );
  }
}
