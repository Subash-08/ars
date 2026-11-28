const assert = require("node:assert/strict");
const { spawn, spawnSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const { MongoClient } = require("mongodb");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());
const token = randomBytes(8).toString("hex");
const dbName = "ars_qa_" + token;
const username = "qa-" + token + "@example.com";
const password = randomBytes(24).toString("hex");
const dist = process.env.NEXT_DIST_DIR || ".next-build";
const origin = "http://localhost:3100";
const env = {
  ...process.env, NEXT_DIST_DIR: dist, MONGODB_DB_NAME: dbName, AUTH_URL: origin,
  AUTH_SECRET: randomBytes(32).toString("hex"), ADMIN_SEED_USERNAME: username, ADMIN_SEED_PASSWORD: password,
  NEXT_TELEMETRY_DISABLED: "1",
};
const output = path.join("test-results", dbName);
fs.mkdirSync(output, { recursive: true });
const log = fs.openSync(path.join(output, "server.log"), "w");
const cookies = new Map();
let checks = 0;
let server;

function storeCookies(response) {
  for (const header of response.headers.getSetCookie()) {
    const pair = header.split(";", 1)[0];
    const at = pair.indexOf("=");
    const key = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (value) cookies.set(key, value);
    else cookies.delete(key);
  }
}

async function request(url, { method = "GET", body, auth = false, requestOrigin = origin, cookie } = {}) {
  return fetch(origin + url, {
    method, redirect: "manual", headers: {
      ...(method !== "GET" && { Origin: requestOrigin }),
      ...(body && !(body instanceof FormData) && !(body instanceof URLSearchParams) && { "Content-Type": "application/json" }),
      ...(auth && { Cookie: cookie || [...cookies].map(pair => pair.join("=")).join("; ") }),
    },
    ...(body && { body: body instanceof FormData || body instanceof URLSearchParams ? body : JSON.stringify(body) }),
    signal: AbortSignal.timeout(20_000),
  });
}

async function expect(url, status, options) {
  const response = await request(url, options);
  if (response.status !== status) {
    assert.fail(`${options?.method || "GET"} ${url} returned ${response.status}, expected ${status}`);
  }
  checks++;
  return response;
}

async function login(secret) {
  const csrf = await expect("/api/auth/csrf", 200, { auth: true });
  storeCookies(csrf);
  const { csrfToken } = await csrf.json();
  const response = await expect("/api/auth/callback/credentials", 302, {
    method: "POST", auth: true, body: new URLSearchParams({ csrfToken, username, password: secret, callbackUrl: "/admin" }),
  });
  storeCookies(response);
  return response.headers.get("location");
}

async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3100"], {
    env, stdio: ["ignore", log, log], windowsHide: true,
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await request("/privacy")).ok) return; } catch {}
    if (server.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error("Test application failed to start. See the integration server log.");
}

async function stop() {
  if (server?.exitCode === null) {
    const exit = once(server, "exit");
    server.kill();
    await exit;
  }
}

async function main() {
  assert.ok(env.MONGODB_URI, "Set MONGODB_URI for isolated Atlas tests.");
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const db = client.db(dbName);
  let owned = false;
  try {
    await db.createCollection("qaMarker");
    owned = true;
    const setup = spawnSync(process.execPath, ["scripts/seed-admin.cjs"], { env, encoding: "utf8", windowsHide: true });
    assert.equal(setup.status, 0, setup.stderr);
    const admin = await db.collection("users").findOne({ username });
    assert.equal(admin.role, "admin");
    assert.match(admin.passwordHash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
    assert.notEqual(admin.passwordHash, password);

    await start();
    for (const url of ["/", "/e-luna", "/finance-offers", "/ownership", "/showrooms", "/about", "/book-test-ride",
      "/privacy", "/booking-terms", "/offer-terms", "/sitemap.xml", "/robots.txt", "/admin/login"]) await expect(url, 200);
    const redirect = await expect("/admin", 307);
    assert.match(redirect.headers.get("location"), /\/admin\/login/);
    for (const url of ["/api/leads", "/api/admin/products", "/api/admin/offers", "/api/admin/banners",
      "/api/admin/categories", "/api/admin/customer-stories", "/api/analytics/stats"]) await expect(url, 401);
    await expect("/api/admin/products", 401, { auth: true, cookie: "authjs.session-token=forged" });

    assert.match(await login("invalid-password"), /CredentialsSignin/);
    assert.match(await login(password), /\/admin$/);
    const session = await (await expect("/api/auth/session", 200, { auth: true })).json();
    assert.equal(session.user.role, "admin");
    assert.equal(session.user.id, admin._id.toString());
    assert.doesNotMatch(JSON.stringify(session), /passwordHash/);
    assert.match(await (await expect("/admin", 200, { auth: true })).text(), /Total enquiries/);
    for (const section of ["analytics", "products", "categories", "offers", "banners", "stories"]) {
      await expect("/admin?section=" + section, 200, { auth: true });
    }
    const mutate = (url, status, method, body) => expect(url, status, { auth: true, method, body });
    await expect("/api/admin/products", 403, { method: "POST", auth: true, body: {}, requestOrigin: "https://elsewhere.example" });

    const enquiry = { name: "QA Sample", phone: "9000000000", assignedBranch: "Madathur", inquiryType: "Test Drive", consent: true, message: "Isolated test" };
    await expect("/api/leads", 400, { method: "POST", body: { ...enquiry, phone: "123" } });
    await expect("/api/leads", 400, { method: "POST", body: { ...enquiry, consent: false } });
    const first = await (await expect("/api/leads", 201, { method: "POST", body: enquiry })).json();
    const repeat = await (await expect("/api/leads", 200, { method: "POST", body: enquiry })).json();
    assert.equal(first.reference, repeat.reference);
    await mutate("/api/leads/" + first.reference, 400, "PATCH", { status: "BOOKED_1000" });
    await mutate("/api/leads/" + first.reference, 200, "PATCH", { status: "CONTACTED", notes: "QA follow-up" });
    assert.equal((await db.collection("leads").findOne({ _id: first.reference })).updatedBy, admin._id.toString());
    await expect("/api/analytics/track", 400, { method: "POST", body: { path: "/" } });
    await expect("/api/analytics/track", 200, { method: "POST", body: { path: "/", consent: true, utmSource: "QA" } });
    const analytics = await (await expect("/api/analytics/stats", 200, { auth: true })).json();
    assert.equal(analytics.stats.totalVisits, 1);

    const product = { name: "QA Vehicle", slug: "qa-vehicle", category: "Personal", price: "₹70,000", range: "100 km",
      speed: "50 km/h", payload: "100 kg", battery: "2 kWh", motor: "1 kW", warranty: "Ask showroom",
      image: "/assets/bikes/studio-yellow-hd.jpg", description: "QA only", isPublished: true, order: 0 };
    const added = await (await mutate("/api/admin/products", 201, "POST", product)).json();
    await mutate("/api/admin/products", 409, "POST", product);
    assert.match(await (await expect("/e-luna/qa-vehicle", 200)).text(), /QA Vehicle/);
    await mutate("/api/admin/products", 200, "PUT", { id: added.product.id, isPublished: false });
    await expect("/e-luna/qa-vehicle", 404);
    await mutate("/api/admin/categories", 201, "POST", { name: "QA category", slug: "qa-category", isActive: true, order: 0 });
    await mutate("/api/admin/offers", 201, "POST", { title: "QA offer", badge: "QA", discount: "QA benefit",
      validTill: "Valid till Dec 31, 2099", description: "QA only", isActive: true, order: 0 });
    const offers = await (await expect("/api/offers", 200)).json();
    assert.equal(offers.offers[0].title, "QA offer");
    assert.equal(offers.offers[0].updatedBy, undefined);
    for (const page of ["/", "/finance-offers"]) {
      const html = await (await expect(page, 200)).text();
      assert.match(html, /QA benefit/);
      assert.match(html, /\/book-test-ride\?inquiry=offer(?:&amp;|&)offer=QA\+offer/);
    }
    await mutate("/api/admin/banners", 201, "POST", { headline: "QA banner", subheadline: "QA only",
      ctaText: "Book a test ride", ctaLink: "/book-test-ride", image: product.image, isActive: true, order: 0 });
    assert.match(await (await expect("/", 200)).text(), /QA banner/);

    const form = new FormData();
    form.set("customerName", "QA Story"); form.set("location", "Salem"); form.set("testimonial", "Isolated QA upload.");
    form.set("kind", "delivery"); form.set("isActive", "false");
    form.set("image", new Blob(["invalid photo"], { type: "image/webp" }), "invalid.webp");
    await mutate("/api/admin/customer-stories", 400, "POST", form);
    const image = fs.readFileSync("public/assets/customer-stories/showroom-red.webp");
    form.set("image", new Blob([image], { type: "image/webp" }), "story.webp");
    await mutate("/api/admin/customer-stories", 200, "POST", form);
    const story = await db.collection("customerStories").findOne({ customerName: "QA Story" });
    try {
      assert.match(story.media.url, /^https:\/\/res\.cloudinary\.com\//);
      assert.equal(story.image, undefined);
      const asset = await fetch(story.media.url, { signal: AbortSignal.timeout(12_000) });
      assert.equal(asset.status, 200);
      await asset.body?.cancel();
      const photo = "/api/customer-stories/" + story._id + "/image";
      await expect(photo, 404);
      await expect(photo, 307, { auth: true });
      await mutate("/api/admin/customer-stories", 200, "PATCH", { id: story._id, isActive: true });
      await expect(photo, 307);
      assert.match(await (await expect("/", 200)).text(), /QA Story/);
      const dashboard = await (await expect("/admin?section=stories", 200, { auth: true })).text();
      assert.match(dashboard, /QA Story/);
    } finally {
      await mutate("/api/admin/customer-stories?id=" + story._id, 200, "DELETE");
    }

    await stop();
    await start();
    const leads = await (await expect("/api/leads", 200, { auth: true })).json();
    assert.equal(leads.leads[0].notes, "QA follow-up");
    await db.collection("users").updateOne({ _id: admin._id }, { $set: { disabled: true } });
    await expect("/api/leads", 401, { auth: true });
    console.log(`PASS: ${checks} production HTTP checks using isolated MongoDB and Cloudinary.`);
  } finally {
    await stop();
    if (owned && /^ars_qa_[a-f0-9]{16}$/.test(dbName)) await db.dropDatabase();
    await client.close();
    fs.closeSync(log);
  }
}

main().catch(error => {
  const safe = error instanceof assert.AssertionError ? error.message : error.name;
  console.error(`Integration checks failed: ${safe}. Logs are under ${output}.`);
  process.exitCode = 1;
});
