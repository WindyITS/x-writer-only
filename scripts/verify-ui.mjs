import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const mockHtml = fs.readFileSync(path.join(__dirname, "mock-x-home.html"), "utf8");
const userDataDir = fs.mkdtempSync("/tmp/xw-verify-");
const artifacts = "/tmp/xw-verify";
fs.mkdirSync(artifacts, { recursive: true });

const context = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  executablePath: process.env.CHROME_PATH || chromium.executablePath(),
  args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`, "--no-sandbox"],
  viewport: { width: 1440, height: 900 },
});

if (!context.serviceWorkers().length) {
  await context.waitForEvent("serviceworker", { timeout: 8000 });
}

const page = context.pages()[0] || (await context.newPage());
await page.route("https://x.com/**", async (route) => {
  await route.fulfill({
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: mockHtml,
  });
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  await page.goto("https://x.com/home", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#xwriter-root .xw-card");
  await page.screenshot({ path: path.join(artifacts, "home.png") });

  await page.fill('[data-role="textarea"]', "Draft this rainy morning note");
  await page.click('[data-action="save-draft"]');
  await page.waitForSelector("[data-draft-id]");
  const draftLabel = await page.locator("[data-draft-id] .xw-draft-text").innerText();
  assert(draftLabel.includes("Draft this rainy morning note"), "draft should appear in the sidebar");

  await page.click('[data-action="new-post"]');
  assert((await page.inputValue('[data-role="textarea"]')) === "", "new post should clear the composer");
  await page.click("[data-draft-id]");
  assert(
    (await page.inputValue('[data-role="textarea"]')).includes("Draft this rainy morning note"),
    "clicking a draft should load it"
  );

  await page.fill('[data-role="textarea"]', "Posted from X Writer verification");
  await page.click('[data-action="post"]');
  await page.waitForSelector("[data-post-id]", { timeout: 8000 });
  const postLabel = await page.locator("[data-post-id] .xw-post-text").innerText();
  assert(postLabel.includes("Posted from X Writer verification"), "posted text should appear under My posts");
  await page.screenshot({ path: path.join(artifacts, "posted.png") });

  await page.goto("https://x.com/explore", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
  assert(page.url().includes("/home"), "explore should redirect to /home, got " + page.url());

  await page.goto("https://x.com/messages", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".xw-back:not([hidden])");
  const overlayHidden = await page.locator(".xw-shell").isHidden();
  assert(overlayHidden, "messages should hide the write overlay");
  await page.screenshot({ path: path.join(artifacts, "messages.png") });

  await page.click(".xw-back");
  await page.waitForSelector("#xwriter-root .xw-card");
  assert(page.url().includes("/home"), "back pill should return home");

  const worker = context.serviceWorkers()[0];
  const extensionId = new URL(worker.url()).host;
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.waitForSelector("#enabled-toggle");
  await popup.screenshot({ path: path.join(artifacts, "popup.png") });
  await popup.click("#enabled-toggle");
  await page.bringToFront();
  await page.waitForTimeout(400);
  const stillEnabled = await page.evaluate(() => document.documentElement.classList.contains("xwriter-enabled"));
  assert(!stillEnabled, "disabling from the popup should take effect immediately");

  console.log("UI verification passed");
} finally {
  await context.close();
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
