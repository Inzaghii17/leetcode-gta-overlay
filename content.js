// ============================================================
// LeetCode GTA Overlay — Content Script
// Detects submission results and shows GTA-style overlays
// ============================================================

(function () {
  'use strict';

  // ---- Constants ----
  const SUCCESS_KEYWORDS = ['Accepted'];
  const FAILURE_KEYWORDS = [
    'Wrong Answer',
    'Time Limit Exceeded',
    'Runtime Error',
    'Memory Limit Exceeded',
    'Compile Error',
    'Output Limit Exceeded',
  ];

  const COOLDOWN_MS = 7000; // Prevent re-triggering within 7s
  const OVERLAY_ID = 'gta-mission-overlay';
  const SUBMIT_ARM_MS = 30000; // Window after Submit click during which detection is live

  // ---- State ----
  let lastTriggerTime = 0;
  let submitArmed = false;   // true only after the Submit button is clicked
  let submitArmTimer = null; // auto-disarms after SUBMIT_ARM_MS
  let settings = {
    soundEnabled: true,
    overlayEnabled: true,
    displayDuration: 5000,
  };

  // ---- Load Settings ----
  function loadSettings() {
    if (chrome?.storage?.local) {
      chrome.storage.local.get(
        ['soundEnabled', 'overlayEnabled', 'displayDuration'],
        (result) => {
          if (result.soundEnabled !== undefined) settings.soundEnabled = result.soundEnabled;
          if (result.overlayEnabled !== undefined) settings.overlayEnabled = result.overlayEnabled;
          if (result.displayDuration !== undefined) settings.displayDuration = result.displayDuration;
        }
      );
    }
  }

  // Listen for settings changes in real-time
  if (chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes.soundEnabled) settings.soundEnabled = changes.soundEnabled.newValue;
        if (changes.overlayEnabled) settings.overlayEnabled = changes.overlayEnabled.newValue;
        if (changes.displayDuration) settings.displayDuration = changes.displayDuration.newValue;
      }
    });
  }

  // ---- Audio Module ----
  const AudioManager = {
    _cache: {},

    _getUrl(filename) {
      return chrome.runtime.getURL(`audio/${filename}`);
    },

    _preload(filename) {
      if (!this._cache[filename]) {
        const audio = new Audio(this._getUrl(filename));
        audio.preload = 'auto';
        audio.volume = 0.7;
        this._cache[filename] = audio;
      }
      return this._cache[filename];
    },

    play(filename) {
      if (!settings.soundEnabled) return;

      try {
        const audio = this._preload(filename);
        // Clone for overlapping plays
        const clone = audio.cloneNode();
        clone.volume = 0.7;
        clone.play().catch((err) => {
          console.warn('[GTA Overlay] Audio playback blocked:', err.message);
        });
      } catch (e) {
        console.warn('[GTA Overlay] Audio error:', e.message);
      }
    },

    playPassed() {
      this.play('mission_passed.mp3');
    },

    playFailed() {
      this.play('mission_failed.mp3');
    },
  };

  // ---- Submit Guard ----
  // Watches for a click on the real Submit button and arms the detection window.
  // LeetCode's Submit button consistently contains the text "Submit" (not "Run").
  const SubmitGuard = {
    _arm() {
      submitArmed = true;
      clearTimeout(submitArmTimer);
      // Auto-disarm after 30s in case the result never comes
      submitArmTimer = setTimeout(() => {
        submitArmed = false;
      }, SUBMIT_ARM_MS);
      console.log('[GTA Overlay] 🟢 Armed — waiting for submission result...');
    },

    _disarm() {
      submitArmed = false;
      clearTimeout(submitArmTimer);
    },

    start() {
      document.body.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;

        // Get the visible text of the button, stripping whitespace
        const label = btn.textContent?.trim();

        // Match exactly "Submit" — ignore "Run", "Run Code", etc.
        if (label === 'Submit') {
          this._arm();
        }
      }, true); // capture phase so we catch it before React
    },
  };

  // ---- Overlay Module ----
  const OverlayManager = {
    _active: false,

    /**
     * Create and show the mission overlay
     * @param {'passed'|'failed'} type
     * @param {string} [subtitle] - e.g. "Wrong Answer"
     */
    show(type, _subtitle) {
      if (!settings.overlayEnabled) return;
      if (this._active) return;
      this._active = true;

      // Remove existing overlay if any
      const existing = document.getElementById(OVERLAY_ID);
      if (existing) existing.remove();

      // Pick the correct image
      const imgFile = type === 'passed' ? 'mission_passed.png' : 'mission_failed.png';
      const imgUrl  = chrome.runtime.getURL(`images/${imgFile}`);

      // Build overlay container (backdrop)
      const overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.className = `gta-overlay gta-overlay--${type}`;

      // The actual GTA image asset
      const img = document.createElement('img');
      img.className = 'gta-overlay__img';
      img.src = imgUrl;
      img.alt = type === 'passed' ? 'Mission Passed!' : 'Mission Failed!';
      overlay.appendChild(img);

      // Insert into page
      document.body.appendChild(overlay);

      // Screen shake for failure
      if (type === 'failed') {
        document.documentElement.classList.add('gta-screen-shake');
        setTimeout(() => {
          document.documentElement.classList.remove('gta-screen-shake');
        }, 600);
      }

      // Play audio
      if (type === 'passed') {
        AudioManager.playPassed();
      } else {
        AudioManager.playFailed();
      }

      // Auto-dismiss
      setTimeout(() => {
        this.dismiss();
      }, settings.displayDuration);
    },

    dismiss() {
      const overlay = document.getElementById(OVERLAY_ID);
      if (!overlay) {
        this._active = false;
        return;
      }

      overlay.classList.add('dismissing');
      overlay.addEventListener(
        'animationend',
        () => {
          overlay.remove();
          this._active = false;
        },
        { once: true }
      );

      // Fallback removal in case animationend doesn't fire
      setTimeout(() => {
        if (document.getElementById(OVERLAY_ID)) {
          overlay.remove();
          this._active = false;
        }
      }, 1200);
    },
  };

  // ---- Detection Module ----
  const DetectionEngine = {
    observer: null,

    /**
     * Check if we should trigger.
     * Requires: Submit button was clicked (not Run), and cooldown has elapsed.
     */
    _canTrigger() {
      // 🔑 Only fire if the real Submit button was clicked
      if (!submitArmed) return false;

      const now = Date.now();
      if (now - lastTriggerTime < COOLDOWN_MS) return false;
      lastTriggerTime = now;
      return true;
    },

    /**
     * Scan a node's text content for result keywords
     */
    _scanNode(node) {
      if (!node || !node.textContent) return null;
      const text = node.textContent.trim();

      // Check for success
      for (const keyword of SUCCESS_KEYWORDS) {
        if (text === keyword || text.startsWith(keyword)) {
          return { type: 'passed', keyword };
        }
      }

      // Check for failure
      for (const keyword of FAILURE_KEYWORDS) {
        if (text === keyword || text.startsWith(keyword)) {
          return { type: 'failed', keyword };
        }
      }

      return null;
    },

    /**
     * Process mutations from MutationObserver
     */
    _handleMutations(mutations) {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          for (const addedNode of mutation.addedNodes) {
            if (addedNode.nodeType !== Node.ELEMENT_NODE) continue;

            // Look at the element and its immediate children
            const elements = [addedNode, ...addedNode.querySelectorAll('*')];
            for (const el of elements) {
              // Skip if it's our overlay
              if (el.closest('#' + OVERLAY_ID)) continue;

              // Check for result status elements
              // LeetCode typically renders results with specific data attributes or
              // within span/div elements with success/error styling
              const text = el.textContent?.trim();
              if (!text) continue;

              // Only match elements where the text content is relatively short
              // (to avoid matching paragraph text that happens to contain "Accepted")
              if (text.length > 50) continue;

              const result = this._scanNode(el);
              if (result && this._canTrigger()) {
                console.log(`[GTA Overlay] Detected: ${result.keyword}`);
                SubmitGuard._disarm(); // consume the armed state
                OverlayManager.show(
                  result.type,
                  result.type === 'failed' ? result.keyword : undefined
                );
                return; // Only trigger once per batch
              }
            }
          }
        }

        // Also check characterData changes (text content updates)
        if (mutation.type === 'characterData') {
          const parent = mutation.target.parentElement;
          if (parent && !parent.closest('#' + OVERLAY_ID)) {
            const text = mutation.target.textContent?.trim();
            if (text && text.length <= 50) {
              const result = this._scanNode(mutation.target);
              if (result && this._canTrigger()) {
                console.log(`[GTA Overlay] Detected (text change): ${result.keyword}`);
                SubmitGuard._disarm(); // consume the armed state
                OverlayManager.show(
                  result.type,
                  result.type === 'failed' ? result.keyword : undefined
                );
                return;
              }
            }
          }
        }
      }
    },

    /**
     * Start observing the DOM for submission results
     */
    start() {
      if (this.observer) {
        this.observer.disconnect();
      }

      this.observer = new MutationObserver((mutations) => {
        this._handleMutations(mutations);
      });

      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });

      console.log('[GTA Overlay] MutationObserver active. Watching for submissions...');
    },

    /**
     * Stop observing
     */
    stop() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    },
  };

  // ---- SPA Navigation Handler ----
  function handleNavigation() {
    // Re-initialize on LeetCode SPA navigation
    let currentUrl = location.href;

    // Observe URL changes via popstate
    window.addEventListener('popstate', () => {
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        SubmitGuard._disarm(); // new page — reset submit state
        DetectionEngine.start();
      }
    });

    // Override pushState to catch SPA navigations
    const originalPushState = history.pushState;
    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        SubmitGuard._disarm(); // new page — reset submit state
        DetectionEngine.start();
      }
    };
  }

  // ---- Initialize ----
  function init() {
    console.log('[GTA Overlay] Initializing on', location.href);
    loadSettings();
    DetectionEngine.start();
    SubmitGuard.start();     // 🔑 arm only on Submit clicks
    handleNavigation();

    // Preload audio files
    AudioManager._preload('mission_passed.mp3');
    AudioManager._preload('mission_failed.mp3');
  }

  // ---- Message Listener (from popup test buttons) ----
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.action === 'testOverlay') {
      OverlayManager.dismiss(); // Clear any existing overlay first
      setTimeout(() => {
        OverlayManager.show(
          message.type,
          message.type === 'failed' ? 'Wrong Answer' : undefined
        );
      }, 100);
      sendResponse({ success: true });
    }
    return true; // Keep channel open for async response
  });

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
