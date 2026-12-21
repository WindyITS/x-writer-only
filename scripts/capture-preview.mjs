import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const mockHtml = fs.readFileSync(path.join(__dirname, "mock-x-home.html"), "utf8");
const outPath = path.join(root, "docs", "preview.png");
const userDataDir = fs.mkdtempSync(path.join(root, ".playwright-"));

fs.mkdirSync(path.join(root, "docs"), { recursive: true });

const chromeForTesting = process.env.CHROME_PATH || chromium.executablePath();

const context = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  executablePath: chromeForTesting,
  args: [
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    "--no-sandbox",
    "--disable-gpu",
  ],
  viewport: { width: 1440, height: 900 },
});

if (!context.serviceWorkers().length) {
  await context.waitForEvent("serviceworker", { timeout: 8000 });
}

try {
  const page = context.pages()[0] || (await context.newPage());
  await page.route("https://x.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: mockHtml,
    });
  });

  await page.goto("https://x.com/home", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#xwriter-root .xw-card", { timeout: 10000 });
  await page.fill('[data-role="textarea"]', "Forgot how much better Codex pro is. Had way too much fun putting this together.");
  await page.waitForTimeout(250);
  await page.screenshot({ path: outPath, type: "png" });
  console.log("Wrote", outPath);
} finally {
  await context.close();
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
