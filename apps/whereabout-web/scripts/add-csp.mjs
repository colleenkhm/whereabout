// Adds a Content-Security-Policy <meta> to every exported page (#121).
//
// GitHub Pages can't send headers, and a static export can't use nonces, so
// each page's inline scripts (Next's hydration payload) are allowed by hash.
// Runs after `next build`; anything new the site loads from another origin
// must be added below, or the browser blocks it (check the console).
//
// A <meta> CSP can't set frame-ancestors (clickjacking); that needs a real
// header, i.e. a host other than GitHub Pages.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import nextEnv from "@next/env";

const OUT = new URL("../out/", import.meta.url).pathname;
nextEnv.loadEnvConfig(new URL("..", import.meta.url).pathname, false);

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const supabaseWs = supabase.replace(/^http/, "ws");
const turnstile = "https://challenges.cloudflare.com";
const umami = ["https://cloud.umami.is", "https://gateway.umami.is"];

function policy(scriptHashes) {
  const directives = {
    "default-src": ["'self'"],
    "script-src": ["'self'", ...scriptHashes, turnstile, umami[0]],
    // React style={} attributes and Leaflet's positioning need inline styles.
    "style-src": ["'self'", "'unsafe-inline'"],
    // blob: for upload previews; data: for Leaflet's inline icons.
    "img-src": ["'self'", "data:", "blob:", "https://flagcdn.com", "https://tile.openstreetmap.org", supabase],
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabase, supabaseWs, ...umami],
    "frame-src": [turnstile],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources.filter(Boolean)].join(" "))
    .join("; ");
}

const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

function addCsp(file) {
  const html = readFileSync(file, "utf8");
  if (/http-equiv="Content-Security-Policy"/i.test(html)) return false;
  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(SCRIPT)) {
    if (/\ssrc\s*=/i.test(attrs) || body === "") continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy([...hashes])}"/>`;
  // First thing in <head>, so it governs every script after it.
  const withMeta = html.replace(/<head\b[^>]*>/i, (head) => head + meta);
  if (withMeta === html) throw new Error(`no <head> in ${file}`);
  writeFileSync(file, withMeta);
  return true;
}

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

if (!supabase) console.warn("add-csp: NEXT_PUBLIC_SUPABASE_URL unset; Supabase calls will be blocked.");
const files = htmlFiles(OUT);
const changed = files.filter(addCsp).length;
console.log(`add-csp: ${changed}/${files.length} pages`);
