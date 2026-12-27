import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const FALLBACK_POS_URL =
  "https://github.com/bhaijew/sole/releases/download/v1.8.31/Sole-What-Setup-1.8.31.exe";
const GITHUB_LATEST_API =
  "https://api.github.com/repos/bhaijew/sole/releases/latest";
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedUrl: string | null = null;
let cachedAt = 0;

async function resolveLatestPosDownloadUrl(): Promise<string> {
  const now = Date.now();
  if (cachedUrl && now - cachedAt < CACHE_TTL_MS) {
    return cachedUrl;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(GITHUB_LATEST_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "SoleWhat-POS-Downloader",
      },
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const exeAsset = data.assets?.find(
        (a) =>
          typeof a.name === "string" &&
          a.name.toLowerCase().endsWith(".exe") &&
          typeof a.browser_download_url === "string"
      );
      if (exeAsset?.browser_download_url) {
        cachedUrl = exeAsset.browser_download_url;
        cachedAt = now;
        return cachedUrl;
      }
    }
  } catch {
    // Fallback gracefully to known latest release URL
  }

  return cachedUrl || FALLBACK_POS_URL;
}

/**
 * API Route: /api/download-pos
 * Redirects directly to the latest GitHub Releases Windows POS installer (.exe)
 * so browsers immediately start auto-downloading without storing binaries on the server.
 */
export async function GET() {
  const githubReleaseUrl = await resolveLatestPosDownloadUrl();
  return NextResponse.redirect(githubReleaseUrl, 307);
}
