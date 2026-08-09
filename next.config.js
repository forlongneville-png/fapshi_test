/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    // Derived automatically from FAPSHI_BASE_URL so the sandbox/live badge
    // on the homepage can never drift out of sync with which environment
    // is actually configured - there's no second place to remember to update.
    NEXT_PUBLIC_FAPSHI_ENV: (process.env.FAPSHI_BASE_URL || "").includes("live.fapshi.com")
      ? "live"
      : "sandbox",
  },
};

module.exports = nextConfig;
