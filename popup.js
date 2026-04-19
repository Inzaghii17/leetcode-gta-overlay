// ============================================================
// LeetCode GTA Overlay — Popup Script
// Handles settings UI and test triggers
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const toggleOverlay = document.getElementById('toggle-overlay');
  const toggleSound = document.getElementById('toggle-sound');
  const durationBtns = document.querySelectorAll('.popup__duration-btn');
  const testPassBtn = document.getElementById('test-pass');
  const testFailBtn = document.getElementById('test-fail');

  // ---- Load Saved Settings ----
  chrome.storage.local.get(
    ['soundEnabled', 'overlayEnabled', 'displayDuration'],
    (result) => {
      toggleOverlay.checked = result.overlayEnabled !== false;
      toggleSound.checked = result.soundEnabled !== false;

      const duration = result.displayDuration || 5000;
      durationBtns.forEach((btn) => {
        btn.classList.toggle(
          'popup__duration-btn--active',
          parseInt(btn.dataset.duration) === duration
        );
      });
    }
  );

  // ---- Toggle Handlers ----
  toggleOverlay.addEventListener('change', () => {
    chrome.storage.local.set({ overlayEnabled: toggleOverlay.checked });
  });

  toggleSound.addEventListener('change', () => {
    chrome.storage.local.set({ soundEnabled: toggleSound.checked });
  });

  // ---- Duration Selector ----
  durationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      durationBtns.forEach((b) => b.classList.remove('popup__duration-btn--active'));
      btn.classList.add('popup__duration-btn--active');
      chrome.storage.local.set({ displayDuration: parseInt(btn.dataset.duration) });
    });
  });

  // ---- Test Buttons ----
  // Send a message to the active tab's content script to show overlay
  function sendTestMessage(type) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'testOverlay',
          type: type,
        }).catch(() => {
          // If content script isn't loaded, show a tooltip
          alert('Navigate to a LeetCode problem page first!');
        });
      }
    });
  }

  testPassBtn.addEventListener('click', () => sendTestMessage('passed'));
  testFailBtn.addEventListener('click', () => sendTestMessage('failed'));
});
