import { NextResponse } from "next/server";
import { getPaymentStatus } from "@/lib/fapshi";

// Proxies GET /payment-status/:transId. This has to go through our own
// server (not called directly from the browser) because it needs the
// apiuser/apikey headers, which must never be exposed to client code.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const transId = searchParams.get("transId");

  if (!transId) {
    return NextResponse.json({ message: "Missing transId" }, { status: 400 });
  }

  try {
    const data = await getPaymentStatus(transId);
    return NextResponse.json(data);
  } catch (err) {
    console.error("payment-status error:", err);
    return NextResponse.json(
      { message: err.message || "Failed to fetch payment status" },
      { status: 500 }
    );
  }
}
