import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// The site version lives in the repo-root pubspec.yaml (see CLAUDE.md's
// Versioning section). The "+BUILD" suffix is dropped for display.
function siteVersion(): string {
  const pubspec = readFileSync(path.join(__dirname, "../../pubspec.yaml"), "utf8");
  const match = pubspec.match(/^version:\s*([0-9]+\.[0-9]+\.[0-9]+)/m);
  if (!match) throw new Error("No semver version: line found in pubspec.yaml");
  return match[1];
}

// Static export: every country page prebuilt to HTML in out/.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_SITE_VERSION: siteVersion() },
};

export default nextConfig;
