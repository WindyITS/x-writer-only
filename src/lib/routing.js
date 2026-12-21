(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterRouting = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RESERVED_PATHS = new Set([
    "home",
    "explore",
    "notifications",
    "messages",
    "compose",
    "search",
    "settings",
    "i",
    "intent",
    "login",
    "logout",
    "signup",
    "tos",
    "privacy",
    "hashtag",
    "share",
  ]);

  function normalizePath(pathname) {
    if (!pathname) return "/";
    let path = String(pathname).split("?")[0].split("#")[0];
    if (!path.startsWith("/")) path = "/" + path;
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    return path;
  }

  function firstSegment(path) {
    return normalizePath(path).split("/").filter(Boolean)[0] || "";
  }

  function isAuthPath(path) {
    const p = normalizePath(path).toLowerCase();
    return (
      p === "/login" ||
      p === "/logout" ||
      p === "/signup" ||
      p.startsWith("/i/flow/") ||
      p.startsWith("/i/jf/") ||
      p === "/account/access" ||
      p.startsWith("/account/access/")
    );
  }

  function isExplorePath(path) {
    const p = normalizePath(path).toLowerCase();
    return (
      p === "/explore" ||
      p.startsWith("/explore/") ||
      p === "/i/trends" ||
      p.startsWith("/i/trends/") ||
      p.startsWith("/i/explore")
    );
  }

  function isMessagesPath(path) {
    const p = normalizePath(path).toLowerCase();
    return (
      p === "/messages" ||
      p.startsWith("/messages/") ||
      p === "/i/chat" ||
      p.startsWith("/i/chat/")
    );
  }

  function isNotificationsPath(path) {
    const p = normalizePath(path).toLowerCase();
    return p === "/notifications" || p.startsWith("/notifications/");
  }

  function isStatusPath(path) {
    const p = normalizePath(path);
    return /^\/[^/]+\/status\/\d+/i.test(p) || /^\/i\/status\/\d+/i.test(p);
  }

  function isSettingsPath(path) {
    const p = normalizePath(path).toLowerCase();
    return p === "/settings" || p.startsWith("/settings/") || p.startsWith("/i/settings");
  }

  function isOwnProfilePath(path, handle) {
    if (!handle) return false;
    const clean = String(handle).replace(/^@/, "").toLowerCase();
    if (!clean) return false;
    const p = normalizePath(path).toLowerCase();
    return p === "/" + clean || p.startsWith("/" + clean + "/");
  }

  function classifyRoute(pathname, handle) {
    const path = normalizePath(pathname);
    const lower = path.toLowerCase();

    if (isAuthPath(lower)) {
      return { mode: "passthrough", path, reason: "auth" };
    }

    if (lower === "/" || lower === "/home") {
      return { mode: "overlay", path, reason: "home" };
    }

    if (lower === "/compose/post" || lower === "/compose/tweet") {
      return { mode: "overlay", path, reason: "compose" };
    }

    if (isExplorePath(lower)) {
      return { mode: "redirect", path, to: "/home", reason: "explore" };
    }

    if (isMessagesPath(lower)) {
      return { mode: "native", path, reason: "messages" };
    }

    if (isNotificationsPath(lower)) {
      return { mode: "native", path, reason: "notifications" };
    }

    if (isStatusPath(path)) {
      return { mode: "native", path, reason: "status" };
    }

    if (isSettingsPath(lower)) {
      return { mode: "native", path, reason: "settings" };
    }

    if (isOwnProfilePath(path, handle)) {
      return { mode: "native", path, reason: "own-profile" };
    }

    return { mode: "redirect", path, to: "/home", reason: "blocked" };
  }

  function shouldHideDistractions(classification) {
    return classification && (classification.mode === "overlay" || classification.mode === "native");
  }

  return {
    RESERVED_PATHS,
    normalizePath,
    firstSegment,
    isAuthPath,
    isExplorePath,
    isMessagesPath,
    isNotificationsPath,
    isStatusPath,
    isOwnProfilePath,
    classifyRoute,
    shouldHideDistractions,
  };
});
