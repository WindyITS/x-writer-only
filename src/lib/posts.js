(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterPosts = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const MAX_POSTS = 40;

  function previewText(text, max) {
    const limit = max || 46;
    const compact = String(text || "").replace(/\s+/g, " ").trim();
    if (!compact) return "Media post";
    if (compact.length <= limit) return compact;
    return compact.slice(0, limit - 1) + "…";
  }

  function statusUrl(handle, id) {
    if (!handle || !id) return null;
    return "https://x.com/" + handle + "/status/" + id;
  }

  function extractStatusId(href) {
    if (!href) return null;
    const match = String(href).match(/\/status\/(\d+)/);
    return match ? match[1] : null;
  }

  function normalizePost(post) {
    return {
      id: post.id || ("local_" + Date.now().toString(36)),
      text: String(post.text || ""),
      createdAt: post.createdAt || Date.now(),
      statusId: post.statusId || null,
      url: post.url || null,
    };
  }

  function upsertPost(posts, incoming) {
    const next = normalizePost(incoming);
    const list = (posts || []).map(normalizePost);
    const index = list.findIndex((post) => {
      if (next.statusId && post.statusId && post.statusId === next.statusId) return true;
      if (next.url && post.url && post.url === next.url) return true;
      return post.id === next.id;
    });
    if (index >= 0) {
      list[index] = { ...list[index], ...next, createdAt: list[index].createdAt || next.createdAt };
    } else {
      list.unshift(next);
    }
    return list
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_POSTS);
  }

  function mergeScrapedPosts(existing, scraped) {
    let list = (existing || []).map(normalizePost);
    (scraped || []).forEach((item) => {
      list = upsertPost(list, item);
    });
    return list;
  }

  function scrapeOwnPosts(doc, handle) {
    if (!doc || !doc.querySelectorAll || !handle) return [];
    const clean = String(handle).replace(/^@/, "").toLowerCase();
    const articles = Array.from(doc.querySelectorAll('article[data-testid="tweet"]'));
    const posts = [];

    articles.forEach((article) => {
      const links = Array.from(article.querySelectorAll('a[href*="/status/"]'));
      const statusLink = links.find((link) => {
        const href = link.getAttribute("href") || "";
        return href.toLowerCase().includes("/" + clean + "/status/");
      });
      if (!statusLink) return;
      const href = statusLink.getAttribute("href");
      const statusId = extractStatusId(href);
      if (!statusId) return;
      const textNode = article.querySelector('[data-testid="tweetText"]');
      const timeNode = article.querySelector("time");
      const createdAt = timeNode && timeNode.getAttribute("datetime")
        ? Date.parse(timeNode.getAttribute("datetime"))
        : Date.now();
      posts.push({
        id: "status_" + statusId,
        text: textNode ? textNode.innerText || textNode.textContent || "" : "",
        createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
        statusId,
        url: href.startsWith("http") ? href : "https://x.com" + href,
      });
    });

    return posts;
  }

  return {
    MAX_POSTS,
    previewText,
    statusUrl,
    extractStatusId,
    normalizePost,
    upsertPost,
    mergeScrapedPosts,
    scrapeOwnPosts,
  };
});
