const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
}

test("manifest is Manifest V3 and points at real files", () => {
  const manifest = readJson("manifest.json");
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "X Writer");
  assert.ok(manifest.permissions.includes("storage"));
  assert.equal(manifest.background.service_worker, "src/background.js");
  assert.equal(manifest.action.default_popup, "popup.html");

  const files = [
    manifest.background.service_worker,
    manifest.action.default_popup,
    "popup.js",
    "popup.css",
    "assets/wallpaper.jpg",
    "icons/icon16.png",
    "icons/icon48.png",
    "icons/icon128.png",
    ...manifest.content_scripts[0].js,
    ...manifest.content_scripts[0].css,
  ];

  files.forEach((rel) => {
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel + " should exist");
  });
});

test("wallpaper is web accessible and host permissions cover X", () => {
  const manifest = readJson("manifest.json");
  const resources = manifest.web_accessible_resources[0].resources;
  assert.ok(resources.includes("assets/wallpaper.jpg"));
  assert.ok(manifest.host_permissions.some((host) => host.includes("x.com")));
  assert.ok(manifest.content_scripts[0].matches.some((host) => host.includes("x.com")));
  assert.equal(manifest.content_scripts[0].run_at, "document_start");
});

test("PNG icons have the expected dimensions", () => {
  function pngSize(rel) {
    const buf = fs.readFileSync(path.join(root, rel));
    assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  assert.deepEqual(pngSize("icons/icon16.png"), { width: 16, height: 16 });
  assert.deepEqual(pngSize("icons/icon48.png"), { width: 48, height: 48 });
  assert.deepEqual(pngSize("icons/icon128.png"), { width: 128, height: 128 });
});
