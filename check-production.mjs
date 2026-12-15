import { createRequire } from "node:module";
const { loadEnvConfig } = createRequire(import.meta.url)("@next/env");
loadEnvConfig(process.cwd());
const env = process.env;
if (env.NEXT_PUBLIC_ENABLE_DEMO === "true") {
  console.error("Disable demo login for production.");
  process.exitCode = 1;
}
if (!env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_live_")) {
  console.error("Live Stripe publishable key missing.");
  process.exitCode = 1;
}
try {
  const url = new URL(env.NEXT_PUBLIC_API_URL);
  if (url.protocol !== "https:" || url.pathname.replace(/\/$/, "") !== "/api" || url.username || url.password || url.search || url.hash) throw Error();
} catch {
  console.error("Set NEXT_PUBLIC_API_URL to the HTTPS backend URL ending in /api.");
  process.exitCode = 1;
}
if (!process.exitCode) console.log("Frontend configuration format checks passed.");

