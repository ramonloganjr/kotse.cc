import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";

const outputRoot = new URL("../.vercel/output/", import.meta.url);

test("emits a routable Vercel Build Output API deployment", async () => {
  const [configRaw, functionConfigRaw, nitroRaw] = await Promise.all([
    readFile(new URL("config.json", outputRoot), "utf8"),
    readFile(new URL("functions/__server.func/.vc-config.json", outputRoot), "utf8"),
    readFile(new URL("nitro.json", outputRoot), "utf8"),
  ]);
  const config = JSON.parse(configRaw);
  const functionConfig = JSON.parse(functionConfigRaw);
  const nitro = JSON.parse(nitroRaw);

  assert.equal(config.version, 3);
  assert.equal(config.framework.name, "nitro");
  assert.ok(config.routes.some((route) => route.handle === "filesystem"));
  assert.ok(config.routes.some((route) => route.src === "/(.*)" && route.dest === "/__server"));
  assert.equal(functionConfig.handler, "index.mjs");
  assert.equal(functionConfig.runtime, "nodejs22.x");
  assert.equal(functionConfig.supportsResponseStreaming, true);
  assert.equal(nitro.preset, "vercel");

  await Promise.all([
    "functions/__server.func/index.mjs",
    "static/og.png",
    "static/site.webmanifest",
    "static/sw.js",
    "static/favicon.ico",
  ].map((path) => access(new URL(path, outputRoot))));
  const cssFiles = await readdir(new URL("static/_next/static/css/", outputRoot));
  assert.ok(cssFiles.some((file) => file.endsWith(".css")));
});

test("the generated Vercel function serves every public application route", async () => {
  const functionUrl = new URL("functions/__server.func/index.mjs", outputRoot);
  functionUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: handler } = await import(functionUrl.href);

  for (const pathname of ["/", "/about", "/terms", "/privacy", "/disclaimer"]) {
    const response = await handler.fetch(new Request(`https://kotse-cc.vercel.app${pathname}`));
    assert.equal(response.status, 200, `${pathname} should be handled by the Vercel function.`);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
    assert.match(await response.text(), /Car Loan Finance Estimator/i);
  }
});
