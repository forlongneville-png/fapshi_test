# Fapshi test app

A minimal Next.js app that pays 129 XAF through Fapshi. One codebase, one
`.env` file - which environment (sandbox or live) it hits depends entirely
on which credentials you put in that file.

## How it's built

- **Home page** (`/`) - one button, fixed 129 XAF. Clicking it calls your
  own backend, which asks Fapshi for a hosted checkout link, then redirects
  the browser there.
- **Fapshi's checkout page** - the user pays with Mobile Money or Orange
  Money on Fapshi's own page. This app never touches card/PIN details.
- **`/success`** - Fapshi redirects the user back here after payment. This
  page politely checks the payment status a few times and shows the result.
  Treat this as a nice-to-look-at confirmation, **not** as proof the money
  moved - a user can close their browser before the redirect fires.
- **`/api/webhook`** - Fapshi calls this directly, server-to-server,
  whenever a payment finishes (SUCCESSFUL / FAILED / EXPIRED). This is the
  one that's actually trustworthy, because it doesn't depend on the user's
  browser doing anything. It checks a secret header before trusting the
  request.

## 1. Get your Fapshi credentials

You need **two separate Fapshi services** - one for sandbox, one for live.
They're not the same service with a toggle; each has its own `apiuser` and
`apikey`.

1. Go to [dashboard.fapshi.com](https://dashboard.fapshi.com) and log in.
2. Create (or open) a service for **sandbox** testing. Copy its `apiuser`
   and `apikey` - find these under the service's API keys section.
3. When you're ready to test with real money, create/open a **live**
   service (this requires an activated Fapshi account) and copy its keys
   too. Live keys are shown once - save them somewhere safe immediately.

## 2. Configure the app

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:

```bash
# Start here, in sandbox mode:
FAPSHI_BASE_URL=https://sandbox.fapshi.com
FAPSHI_API_USER=<your sandbox apiuser>
FAPSHI_API_KEY=<your sandbox apikey>

FAPSHI_WEBHOOK_SECRET=<any random string you make up>

NEXT_PUBLIC_APP_URL=http://localhost:3000
PAYMENT_AMOUNT_XAF=129
```

`.env.example` has more detail on every one of these if anything's unclear.

## 3. Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click pay. You'll
land on Fapshi's sandbox checkout page. Use one of these test numbers to
control the outcome (any other number gives a random result):

| Outcome | MTN Cameroon | Orange Cameroon |
|---|---|---|
| ✅ Success | 670000000 | 690000000 |
| ❌ Failure | 670000001 | 690000001 |

Webhooks won't reach `localhost` from the internet, so to test the webhook
locally you'd need a tunnel (e.g. `ngrok http 3000`) and to paste that
tunnel URL into the dashboard as described below. For a first pass, it's
simpler to just deploy to Vercel (step 5) and test the webhook there.

## 4. Set the webhook on the Fapshi dashboard

For **each** service (sandbox and, later, live) separately:

1. Open the service on [dashboard.fapshi.com](https://dashboard.fapshi.com).
2. Find the **Webhook** field and set it to:
   `https://<your-deployed-url>/api/webhook`
3. Find the webhook **secret** field and set it to the exact same string
   you put in `FAPSHI_WEBHOOK_SECRET`. This is what lets `/api/webhook`
   confirm a request genuinely came from Fapshi and not someone else
   pretending it did. The dashboard won't show you whether a secret is
   already set (that's intentional, on Fapshi's side) - if in doubt, just
   set it again.

## 5. Deploy to Vercel

1. Unzip this project.
2. Create a new GitHub repo and push it:
   ```bash
   git init
   git add .
   git commit -m "Fapshi test app"
   git branch -M main
   git remote add origin <your-new-repo-url>
   git push -u origin main
   ```
3. On [vercel.com](https://vercel.com), import that GitHub repo.
4. Before the first deploy, add these environment variables in Vercel's
   project settings (Settings → Environment Variables) - use the *same*
   names as in `.env.example`:
   - `FAPSHI_BASE_URL`
   - `FAPSHI_API_USER`
   - `FAPSHI_API_KEY`
   - `FAPSHI_WEBHOOK_SECRET`
   - `NEXT_PUBLIC_APP_URL` → set this to your actual Vercel URL, e.g.
     `https://your-project-name.vercel.app` (no trailing slash). You'll
     only know the exact URL after the first deploy, so deploy once, then
     come back and set this, then redeploy.
   - `PAYMENT_AMOUNT_XAF` → `129`
5. Deploy. Once it's live, go back to the Fapshi dashboard and set the
   webhook URL to `https://your-project-name.vercel.app/api/webhook`
   (step 4 above).
6. Test the full flow on the real deployed URL, using the sandbox test
   numbers from step 3.
7. Check **Vercel → your project → Logs** to see the webhook events land -
   look for lines like `Fapshi webhook received: ...` and
   `✅ Payment ... confirmed successful`.

## 6. Going live

When sandbox testing looks right end to end (checkout → redirect →
webhook log), switch to real money by changing three Vercel environment
variables and redeploying:

```bash
FAPSHI_BASE_URL=https://live.fapshi.com
FAPSHI_API_USER=<your LIVE apiuser>
FAPSHI_API_KEY=<your LIVE apikey>
```

Then repeat step 4 for your live service (its own webhook URL + its own
secret), and redeploy. The homepage badge ("Sandbox · test mode" /
"Live · real money") is generated from `FAPSHI_BASE_URL` automatically, so
it always reflects whichever environment is actually wired up - it's a
quick way to glance at the deployed site and confirm which mode it's in
before you click pay.

**129 XAF is genuinely tiny, but it's real money once you're on live
credentials.** Everything above still applies exactly the same way -
nothing about the code changes, only which credentials it's holding.

## Project structure

```
src/
  app/
    page.js                    # Home / pay button
    success/page.js            # Post-payment landing + status polling
    globals.css                # All styling
    api/
      initiate-pay/route.js    # Creates the Fapshi payment link (server-side amount)
      payment-status/route.js  # Proxies status checks (keeps API keys server-side)
      webhook/route.js         # Receives Fapshi's payment status events
  lib/
    fapshi.js                  # Fapshi API client (initiate-pay, payment-status)
.env.example                   # All config, documented inline
```

## Notes on how this was built

- The amount (129 XAF) is set **only** on the server, in
  `src/app/api/initiate-pay/route.js`. The client never sends a price, so
  there's nothing to tamper with from devtools.
- API credentials never reach the browser - both `initiate-pay` and
  `payment-status` are called from Next.js API routes, not client code.
- The success page polls `payment-status` a maximum of 5 times, 3 seconds
  apart, well under Fapshi's 6-requests-per-minute limit on that endpoint.
- Pinned to `next@14.2.35` specifically - this patches a real, disclosed
  RCE in earlier Next.js versions using the App Router
  ([nextjs.org/blog/security-update-2025-12-11](https://nextjs.org/blog/security-update-2025-12-11)).
  Worth keeping in mind if you later bump the Next.js version yourself.
