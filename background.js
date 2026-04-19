// ============================================================
// LeetCode GTA Overlay — Background Service Worker
// ============================================================

// Set default settings on install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({
      soundEnabled: true,
      overlayEnabled: true,
      displayDuration: 5000, // milliseconds
    });
    console.log('[GTA Overlay] Extension installed. Defaults set.');
  }
});
