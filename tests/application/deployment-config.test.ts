import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("defines explicit, isolated Cloudflare and Vercel build targets", async () => {
  const [packageRaw, vercelRaw, viteConfig, styles] = await Promise.all([
    readFile(new URL("../../package.json", import.meta.url), "utf8"),
    readFile(new URL("../../vercel.json", import.meta.url), "utf8"),
    readFile(new URL("../../vite.config.ts", import.meta.url), "utf8"),
    readFile(new URL("../../app/globals.css", import.meta.url), "utf8"),
  ]);
  const packageManifest = JSON.parse(packageRaw);
  const vercel = JSON.parse(vercelRaw);

  assert.equal(packageManifest.scripts["build:vercel"], "NITRO_PRESET=vercel vite build");
  assert.equal(packageManifest.devDependencies.nitro, "3.0.260610-beta");
  assert.equal(vercel.framework, "nitro");
  assert.equal(vercel.buildCommand, "npm run build:vercel");
  assert.equal("outputDirectory" in vercel, false, "Nitro must publish through Vercel's Build Output API directory.");
  assert.match(viteConfig, /process\.env\.VERCEL === "1"/);
  assert.match(viteConfig, /process\.env\.NITRO_PRESET === "vercel"/);
  assert.match(viteConfig, /import\("nitro\/vite"\)/);
  assert.match(viteConfig, /import\("@cloudflare\/vite-plugin"\)/);
  assert.match(styles, /^@import "tailwindcss\/index\.css";/);

  const globalHeaders = vercel.headers.find(({ source }: { source: string }) => source === "/(.*)");
  const serviceWorkerHeaders = vercel.headers.find(({ source }: { source: string }) => source === "/sw.js");
  assert.ok(globalHeaders?.headers.some(({ key }: { key: string }) => key === "Content-Security-Policy"));
  assert.ok(globalHeaders?.headers.some(({ key }: { key: string }) => key === "X-Content-Type-Options"));
  assert.deepEqual(serviceWorkerHeaders?.headers, [
    { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
  ]);
});
