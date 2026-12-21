(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.XWriterOverlay = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const EMOJIS = [
    "😀","😁","😂","🤣","😊","😍","😘","😎",
    "🤔","😅","😢","😭","😡","👍","👎","🙏",
    "🔥","✨","🎉","❤️","💯","✅","👀","🤝",
    "☕","🌧️","🌙","⭐","📝","🚀","💡","🎧",
  ];

  function svg(path) {
    return (
      '<svg class="xw-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      path +
      "</svg>"
    );
  }

  const ICONS = {
    compose: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>'),
    profile: svg('<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/>'),
    replies: svg('<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>'),
    messages: svg('<path d="M4 6h16v10H7l-3 3z"/>'),
    drafts: svg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>'),
    collapse: svg('<path d="M4 6h16M4 12h10M4 18h16"/>'),
    media: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5.5-5.5L7 19"/>'),
    emoji: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>'),
    bookmark: svg('<path d="M7 4h10v16l-5-3-5 3z"/>'),
    pause: svg('<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>'),
    play: svg('<path d="M8 5v14l11-7z"/>'),
  };

  function el(html) {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  }

  function createOverlay() {
    const root = document.createElement("div");
    root.id = "xwriter-root";
    root.innerHTML = [
      '<div class="xw-shell">',
      '  <aside class="xw-sidebar">',
      '    <div class="xw-sidebar-header">',
      '      <div class="xw-brand">X Writer</div>',
      '      <button class="xw-icon-btn" data-action="collapse" title="Collapse sidebar" aria-label="Collapse sidebar">' + ICONS.collapse + "</button>",
      "    </div>",
      '    <nav class="xw-nav">',
      '      <button class="xw-nav-item is-active" data-action="new-post">' + ICONS.compose + '<span class="xw-nav-label">New post</span></button>',
      '      <button class="xw-nav-item" data-action="profile">' + ICONS.profile + '<span class="xw-nav-label">My profile</span></button>',
      '      <button class="xw-nav-item" data-action="replies">' + ICONS.replies + '<span class="xw-nav-label">Replies</span></button>',
      '      <button class="xw-nav-item" data-action="messages">' + ICONS.messages + '<span class="xw-nav-label">Messages</span></button>',
      '      <button class="xw-nav-item" data-action="drafts">' + ICONS.drafts + '<span class="xw-nav-label">Drafts</span></button>',
      "    </nav>",
      '    <div class="xw-section">Drafts</div>',
      '    <div class="xw-list xw-list-drafts" data-role="drafts"></div>',
      '    <div class="xw-section">My posts</div>',
      '    <div class="xw-list xw-list-posts" data-role="posts"></div>',
      "  </aside>",
      '  <main class="xw-canvas" data-role="canvas">',
      '    <div class="xw-stage">',
      '      <h1 class="xw-heading">What\'s on your mind today?</h1>',
      '      <section class="xw-card">',
      '        <textarea class="xw-textarea" data-role="textarea" maxlength="10000" placeholder="Write a post..." rows="4"></textarea>',
      '        <div class="xw-media-row" data-role="media"></div>',
      '        <div class="xw-toolbar">',
      '          <button class="xw-icon-btn" data-action="media" title="Add media" aria-label="Add media">' + ICONS.media + "</button>",
      '          <button class="xw-icon-btn" data-action="emoji" title="Emoji" aria-label="Emoji">' + ICONS.emoji + "</button>",
      '          <div class="xw-toolbar-spacer"></div>',
      '          <span class="xw-count" data-role="count">0 / 280</span>',
      '          <button class="xw-save" data-action="save-draft">' + ICONS.bookmark + " Save draft</button>",
      '          <button class="xw-post" data-action="post" disabled>Post</button>',
      "        </div>",
      '        <div class="xw-emoji-pop" data-role="emoji"></div>',
      "      </section>",
      "    </div>",
      '    <div class="xw-fabs">',
      '      <button class="xw-fab" data-action="messages" title="Messages" aria-label="Messages"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f4f4f5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16v10H7l-3 3z"/></svg></button>',
      '      <button class="xw-fab" data-action="pause" title="Pause X Writer" aria-label="Pause X Writer"><svg viewBox="0 0 24 24" width="18" height="18" fill="#f4f4f5" aria-hidden="true"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg></button>',
      "    </div>",
      '    <input class="xw-hidden-file" data-role="file" type="file" accept="image/*,video/*" multiple />',
      "  </main>",
      "</div>",
      '<button class="xw-back" data-action="back" hidden>Back to X Writer</button>',
      '<button class="xw-resume" data-action="resume" hidden>Resume X Writer</button>',
      '<div class="xw-toast" data-role="toast"></div>',
    ].join("");

    const emojiPop = root.querySelector('[data-role="emoji"]');
    EMOJIS.forEach((emoji) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = emoji;
      button.dataset.emoji = emoji;
      emojiPop.appendChild(button);
    });

    return root;
  }

  function setWallpaper(root, url) {
    const canvas = root.querySelector('[data-role="canvas"]');
    if (canvas) canvas.style.backgroundImage = 'url("' + url + '")';
  }

  function setCollapsed(root, collapsed) {
    const shell = root.querySelector(".xw-shell");
    if (shell) shell.classList.toggle("is-collapsed", Boolean(collapsed));
  }

  function setMode(root, mode, paused) {
    const shell = root.querySelector(".xw-shell");
    const back = root.querySelector(".xw-back");
    const resume = root.querySelector(".xw-resume");
    const overlay = mode === "overlay" && !paused;
    if (shell) shell.hidden = !overlay;
    if (back) back.hidden = !(mode === "native" && !paused);
    if (resume) resume.hidden = !paused;
    root.hidden = mode === "passthrough" || mode === "off";
  }

  function renderDrafts(root, drafts, previewText) {
    const list = root.querySelector('[data-role="drafts"]');
    list.replaceChildren();
    if (!drafts.length) {
      const empty = document.createElement("div");
      empty.className = "xw-empty";
      empty.textContent = "No drafts yet";
      list.appendChild(empty);
      return;
    }
    drafts.forEach((draft) => {
      const item = document.createElement("div");
      item.className = "xw-list-item";
      item.dataset.draftId = draft.id;
      const text = document.createElement("span");
      text.className = "xw-draft-text";
      text.textContent = previewText(draft.text);
      const del = document.createElement("button");
      del.className = "xw-draft-delete";
      del.type = "button";
      del.dataset.action = "delete-draft";
      del.dataset.draftId = draft.id;
      del.setAttribute("aria-label", "Delete draft");
      del.textContent = "×";
      item.appendChild(text);
      item.appendChild(del);
      list.appendChild(item);
    });
  }

  function renderPosts(root, posts, previewText) {
    const list = root.querySelector('[data-role="posts"]');
    list.replaceChildren();
    if (!posts.length) {
      const empty = document.createElement("div");
      empty.className = "xw-empty";
      empty.textContent = "Posts you publish will land here";
      list.appendChild(empty);
      return;
    }
    posts.forEach((post) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "xw-list-item";
      item.dataset.postId = post.id;
      const text = document.createElement("span");
      text.className = "xw-post-text";
      text.textContent = previewText(post.text);
      item.appendChild(text);
      list.appendChild(item);
    });
  }

  function renderMedia(root, files) {
    const row = root.querySelector('[data-role="media"]');
    row.replaceChildren();
    files.forEach((file, index) => {
      const chip = document.createElement("div");
      chip.className = "xw-media-chip";
      const url = URL.createObjectURL(file);
      if (file.type.startsWith("video/")) {
        const video = document.createElement("video");
        video.src = url;
        video.muted = true;
        chip.appendChild(video);
      } else {
        const img = document.createElement("img");
        img.src = url;
        img.alt = file.name;
        chip.appendChild(img);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.dataset.action = "remove-media";
      remove.dataset.index = String(index);
      remove.textContent = "×";
      chip.appendChild(remove);
      row.appendChild(chip);
    });
  }

  function updateComposerState(root, text, hasMedia, composerApi) {
    const count = root.querySelector('[data-role="count"]');
    const post = root.querySelector('[data-action="post"]');
    const used = composerApi.graphemeLength(text);
    const remaining = composerApi.MAX_CHARS - used;
    count.textContent = used + " / " + composerApi.MAX_CHARS;
    count.classList.toggle("is-warn", remaining <= 20 && remaining >= 0);
    count.classList.toggle("is-over", remaining < 0);
    const ready = composerApi.canSubmit(text, hasMedia);
    post.disabled = !ready;
    post.classList.toggle("is-ready", ready);
  }

  function showToast(root, message, isError) {
    const toast = root.querySelector('[data-role="toast"]');
    toast.textContent = message;
    toast.classList.add("is-visible");
    toast.classList.toggle("is-error", Boolean(isError));
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2800);
  }

  return {
    ICONS,
    EMOJIS,
    createOverlay,
    setWallpaper,
    setCollapsed,
    setMode,
    renderDrafts,
    renderPosts,
    renderMedia,
    updateComposerState,
    showToast,
    el,
  };
});
