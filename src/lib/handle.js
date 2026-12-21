(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterHandle = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RESERVED = new Set([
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
    "jobs",
    "communities",
  ]);

  function sanitizeHandle(value) {
    if (!value) return null;
    const handle = String(value).trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
    if (RESERVED.has(handle.toLowerCase())) return null;
    return handle;
  }

  function handleFromProfileHref(href) {
    if (!href) return null;
    try {
      const url = href.startsWith("http")
        ? new URL(href)
        : new URL(href, "https://x.com");
      const segment = url.pathname.split("/").filter(Boolean)[0];
      return sanitizeHandle(segment);
    } catch (_err) {
      return sanitizeHandle(String(href).replace(/^\//, "").split("/")[0]);
    }
  }

  function detectHandleFromDocument(doc) {
    if (!doc || !doc.querySelector) return null;
    const profileLink = doc.querySelector('[data-testid="AppTabBar_Profile_Link"]');
    if (profileLink) {
      const fromLink = handleFromProfileHref(profileLink.getAttribute("href"));
      if (fromLink) return fromLink;
    }

    const accountSwitcher = doc.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]');
    if (accountSwitcher) {
      const text = accountSwitcher.textContent || "";
      const match = text.match(/@([A-Za-z0-9_]{1,15})/);
      if (match) return sanitizeHandle(match[1]);
    }

    return null;
  }

  return {
    RESERVED,
    sanitizeHandle,
    handleFromProfileHref,
    detectHandleFromDocument,
  };
});
