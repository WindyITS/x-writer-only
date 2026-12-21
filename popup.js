const enabledToggle = document.getElementById("enabled-toggle");
const wallpaperInput = document.getElementById("wallpaper-input");
const resetWallpaper = document.getElementById("reset-wallpaper");
const preview = document.getElementById("wallpaper-preview");

const DEFAULT_WALLPAPER = chrome.runtime.getURL("assets/wallpaper.jpg");

function setPreview(dataUrl) {
  preview.style.backgroundImage = "url(" + (dataUrl || DEFAULT_WALLPAPER) + ")";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

chrome.storage.local.get(["xwriter_enabled", "xwriter_wallpaper"], (stored) => {
  enabledToggle.checked = stored.xwriter_enabled !== false;
  setPreview(stored.xwriter_wallpaper || null);
});

enabledToggle.addEventListener("change", () => {
  chrome.storage.local.set({ xwriter_enabled: enabledToggle.checked });
});

wallpaperInput.addEventListener("change", async () => {
  const file = wallpaperInput.files && wallpaperInput.files[0];
  if (!file) return;
  const dataUrl = await readFileAsDataUrl(file);
  chrome.storage.local.set({ xwriter_wallpaper: dataUrl }, () => {
    setPreview(dataUrl);
  });
  wallpaperInput.value = "";
});

resetWallpaper.addEventListener("click", () => {
  chrome.storage.local.set({ xwriter_wallpaper: null }, () => {
    setPreview(null);
  });
});
