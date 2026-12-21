const test = require("node:test");
const assert = require("node:assert/strict");
const Routing = require("../src/lib/routing.js");

test("home routes show the write-only overlay", () => {
  assert.equal(Routing.classifyRoute("/home", "writer").mode, "overlay");
  assert.equal(Routing.classifyRoute("/", "writer").mode, "overlay");
  assert.equal(Routing.classifyRoute("/home/", "writer").mode, "overlay");
});

test("explore and trends redirect home", () => {
  assert.deepEqual(Routing.classifyRoute("/explore", "writer"), {
    mode: "redirect",
    path: "/explore",
    to: "/home",
    reason: "explore",
  });
  assert.equal(Routing.classifyRoute("/explore/tabs/for_you", "writer").mode, "redirect");
  assert.equal(Routing.classifyRoute("/i/trends", "writer").to, "/home");
});

test("replies, DMs, statuses, and own profile stay on native X", () => {
  assert.equal(Routing.classifyRoute("/notifications/mentions", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/messages", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/messages/123", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/i/chat", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/writer/status/123456", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/someone/status/99", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/writer", "writer").mode, "native");
  assert.equal(Routing.classifyRoute("/Writer/with_replies", "writer").mode, "native");
});

test("other people's profiles and search are blocked", () => {
  assert.equal(Routing.classifyRoute("/someoneelse", "writer").mode, "redirect");
  assert.equal(Routing.classifyRoute("/search", "writer").mode, "redirect");
  assert.equal(Routing.classifyRoute("/i/grok", "writer").mode, "redirect");
});

test("login flows pass through so the user can sign in", () => {
  assert.equal(Routing.classifyRoute("/i/flow/login", null).mode, "passthrough");
  assert.equal(Routing.classifyRoute("/login", null).mode, "passthrough");
});

test("normalizePath strips trailing slashes and queries", () => {
  assert.equal(Routing.normalizePath("/home/?foo=1"), "/home");
  assert.equal(Routing.normalizePath("messages"), "/messages");
});
