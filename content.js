const SITE_DEFS = {
  youtube: {
    featureDefs: [
      { id: "YT_SHORTS", defaultEnabled: true },
      { id: "YT_VIDEO_SIDEBAR", defaultEnabled: true },
      { id: "YT_HOMESCREEN", defaultEnabled: true },
      { id: "YT_SUBSCRIPTIONS_HIDE", defaultEnabled: false },
      { id: "YT_SUBSCRIPTIONS_FEED_HIDE", defaultEnabled: false },
      { id: "YT_VIDEO_ENDCARD", defaultEnabled: true },
      { id: "YT_SHORTS_NEXT_SHORT", defaultEnabled: false },
      { id: "YT_DISABLE_AUTOPLAY", defaultEnabled: true },
      { id: "YT_COMMENTS_DISABLE", defaultEnabled: false },
      { id: "YT_TIMER_MODE", defaultEnabled: false },
      { id: "YT_TIMER_SHOW_REMAINING", defaultEnabled: false },
      { id: "GRAYSCALE", defaultEnabled: false },
    ],
    ruleDefs: [
      { id: "yt-shorts-nav", keys: ["YT_SHORTS"], mode: "any" },
      {
        id: "yt-shorts-home-shelf",
        keys: ["YT_SHORTS", "YT_HOMESCREEN"],
        mode: "any",
      },
      { id: "yt-shorts-search-shelf", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-shorts-search-tab", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-search-filter-shorts", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-home-feed", keys: ["YT_HOMESCREEN"], mode: "any" },
      { id: "yt-watch-endscreen", keys: ["YT_VIDEO_ENDCARD"], mode: "any" },
      { id: "yt-video-sidebar", keys: ["YT_VIDEO_SIDEBAR"], mode: "any" },
      { id: "yt-disable-autoplay", keys: ["YT_DISABLE_AUTOPLAY"], mode: "any" },
      { id: "yt-channel-shorts-tab", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-channel-shorts-grid", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-channel-shorts-shelf", keys: ["YT_SHORTS"], mode: "any" },
      { id: "yt-mobile-shorts-lockup", keys: ["YT_SHORTS"], mode: "any" },
      {
        id: "yt-shorts-next-short",
        keys: ["YT_SHORTS_NEXT_SHORT"],
        mode: "any",
      },
      { id: "yt-comments-disable", keys: ["YT_COMMENTS_DISABLE"], mode: "any" },
      {
        id: "yt-subscriptions-hide",
        keys: ["YT_SUBSCRIPTIONS_HIDE"],
        mode: "any",
      },
      {
        id: "yt-subscriptions-feed-hide",
        keys: ["YT_SUBSCRIPTIONS_HIDE", "YT_SUBSCRIPTIONS_FEED_HIDE"],
        mode: "any",
      },
    ],
  },
  instagram: {
    featureDefs: [
      { id: "INSTA_HIDE_ADS_HOMEFEED", defaultEnabled: true },
      { id: "INSTA_HIDE_REELS_BUTTON", defaultEnabled: true },
      { id: "INSTA_HIDE_EXPLORE_BUTTON", defaultEnabled: true },
      { id: "INSTA_TIMER_MODE", defaultEnabled: false },
      { id: "INSTA_TIMER_SHOW_REMAINING", defaultEnabled: false },
      { id: "GRAYSCALE", defaultEnabled: false },
    ],
    ruleDefs: [
      {
        id: "insta-hide-ads-homefeed",
        keys: ["INSTA_HIDE_ADS_HOMEFEED"],
        mode: "any",
      },
      {
        id: "insta-hide-reels-button",
        keys: ["INSTA_HIDE_REELS_BUTTON"],
        mode: "any",
      },
      {
        id: "insta-hide-explore-button",
        keys: ["INSTA_HIDE_EXPLORE_BUTTON"],
        mode: "any",
      },
    ],
  },
};

const SITE_DEFAULT_ID = "youtube";
const INLINE_HIDE_ATTR = "data-ff-inline-hidden";
const ENDCARD_HIDE_ATTR = "data-ff-endcard-hidden";
// Hidden via a CSS rule on the attribute (not inline display) so it never
// clashes with the Shorts cleanup, which hides some of the same tiles inline.
const TIMER_HIDE_ATTR = "data-ff-timer-hidden";
const VIDEO_TILE_SELECTOR = [
  "ytd-rich-item-renderer",
  "ytd-video-renderer",
  "ytd-compact-video-renderer",
  "ytd-grid-video-renderer",
  "yt-lockup-view-model",
  "ytm-video-with-context-renderer",
  "ytm-compact-video-renderer",
].join(",");
const VIDEO_THUMB_SELECTOR =
  "ytd-thumbnail, yt-thumbnail-view-model, ytm-thumbnail-cover";
const CUSTOM_RULES_STYLE_ID = "ff-custom-rules-style";
const GRAYSCALE_STYLE_ID = "ff-grayscale-style";
const SETTINGS_VERSION_KEY = "settingsVersion";
const TIMER_KEY = "timerSessions";
const TIMER_MAX_TICK_MS = 2000;
const TIMER_MEDIA_EVENTS = ["play", "pause", "ended", "timeupdate"];
const CURRENT_SETTINGS_VERSION = chrome.runtime.getManifest().version;
const defaults = {
  globalEnabled: true,
  customRulesEnabled: true,
  customRulesText: "",
  sites: Object.keys(SITE_DEFS).reduce((siteAcc, siteId) => {
    const site = SITE_DEFS[siteId];
    siteAcc[siteId] = {
      features: site.featureDefs.reduce((featureAcc, feature) => {
        featureAcc[feature.id] = feature.defaultEnabled;
        return featureAcc;
      }, {}),
    };
    return siteAcc;
  }, {}),
};

let state = {
  globalEnabled: defaults.globalEnabled,
  customRulesEnabled: defaults.customRulesEnabled,
  customRulesText: defaults.customRulesText,
  sites: cloneSites(defaults.sites),
};
let initialized = false;
let currentSiteId = SITE_DEFAULT_ID;

function cloneSites(sourceSites) {
  return Object.keys(SITE_DEFS).reduce((siteAcc, siteId) => {
    const site = SITE_DEFS[siteId];
    const sourceSite =
      sourceSites && sourceSites[siteId] ? sourceSites[siteId] : {};
    const sourceFeatures = sourceSite.features || {};

    siteAcc[siteId] = {
      features: site.featureDefs.reduce((featureAcc, feature) => {
        featureAcc[feature.id] =
          typeof sourceFeatures[feature.id] === "boolean"
            ? sourceFeatures[feature.id]
            : feature.defaultEnabled;
        return featureAcc;
      }, {}),
    };

    return siteAcc;
  }, {});
}

function isFeatureEnabled(featureKey) {
  const site = state.sites[currentSiteId] || defaults.sites[SITE_DEFAULT_ID];
  return Boolean(site.features[featureKey]);
}

function getCurrentSiteId() {
  const hostname = window.location.hostname.toLowerCase();
  if (hostname === "instagram.com" || hostname.endsWith(".instagram.com")) {
    return "instagram";
  }
  if (hostname === "youtube.com" || hostname.endsWith(".youtube.com")) {
    return "youtube";
  }

  return SITE_DEFAULT_ID;
}

// Collects element nodes added since the last animation frame so dynamic
// rules only scan freshly-inserted subtrees instead of the whole document.
let pendingRoots = new Set();
let pendingFrame = 0;

function flushPendingRoots() {
  pendingFrame = 0;
  if (!pendingRoots.size) return;
  const roots = Array.from(pendingRoots);
  pendingRoots.clear();
  applyDynamicRules(roots);
}

// Throttled to at most one run per animation frame. YouTube fires many DOM
// mutations per second, so we coalesce them and process only the added nodes
// instead of re-scanning the whole document on every mutation batch.
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    mutation.addedNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        pendingRoots.add(node);
      }
    });
  }
  if (pendingFrame || !pendingRoots.size) return;
  pendingFrame = requestAnimationFrame(flushPendingRoots);
});

let isObserverRunning = false;

// Evaluates a rule based on its keys and mode. For 'all' mode, all keys must be enabled. For 'any' mode, at least one key must be enabled.
function evaluateRule(rule) {
  if (!state.globalEnabled || !rule.keys.length) return false;
  if (rule.mode === "all") {
    return rule.keys.every(isFeatureEnabled);
  }
  return rule.keys.some(isFeatureEnabled);
}

function setRootAttr(name, enabled) {
  if (enabled) {
    document.documentElement.setAttribute(name, "1");
    return;
  }
  document.documentElement.removeAttribute(name);
}

function applyRuleAttributes() {
  setRootAttr("data-ff-global", state.globalEnabled);

  const site = SITE_DEFS[currentSiteId] || SITE_DEFS[SITE_DEFAULT_ID];

  site.featureDefs.forEach((feature) => {
    setRootAttr(
      `data-ff-feature-${feature.id.toLowerCase()}`,
      state.globalEnabled && isFeatureEnabled(feature.id),
    );
  });

  site.ruleDefs.forEach((rule) => {
    setRootAttr(`data-ff-rule-${rule.id}`, evaluateRule(rule));
  });
}

function getCustomRuleSelectors(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((selector) => {
      try {
        document.querySelector(selector);
        return true;
      } catch {
        return false;
      }
    });
}

function removeCustomRulesStyle() {
  const existingStyle = document.getElementById(CUSTOM_RULES_STYLE_ID);
  if (existingStyle) {
    existingStyle.remove();
  }
}

function applyCustomRulesStyle() {
  removeCustomRulesStyle();

  if (!state.globalEnabled || !state.customRulesEnabled) return;

  const selectors = getCustomRuleSelectors(state.customRulesText);
  if (!selectors.length) return;

  const style = document.createElement("style");
  style.id = CUSTOM_RULES_STYLE_ID;
  style.textContent = selectors
    .map((selector) => `${selector} { display: none !important; }`)
    .join("\n");
  (document.head || document.documentElement).appendChild(style);
}

function removeGrayscaleStyle() {
  const existing = document.getElementById(GRAYSCALE_STYLE_ID);
  if (existing) {
    existing.remove();
  }
}

function applyGrayscaleStyle() {
  removeGrayscaleStyle();
  if (!state.globalEnabled) return;
  if (!isFeatureEnabled("GRAYSCALE")) return;

  const style = document.createElement("style");
  style.id = GRAYSCALE_STYLE_ID;
  style.textContent = `
        html {
            filter: grayscale(100%) !important;
        }
    `;
  (document.head || document.documentElement).appendChild(style);
}

// Runs fn for every element matching selector within root, including root
// itself. When root is the document, falls back to a full-document scan; for
// an added subtree it checks the node and its descendants only.
function eachMatch(root, selector, fn) {
  if (root === document) {
    document.querySelectorAll(selector).forEach(fn);
    return;
  }
  if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
  if (root.matches(selector)) fn(root);
  root.querySelectorAll(selector).forEach(fn);
}

// Hides Shorts elements that may not be covered by CSS rules, based on their aria-label. This is necessary because some Shorts elements are rendered in a way that makes them difficult to target with CSS alone. By using an inline style, we can ensure they are hidden regardless of their position in the DOM or how they are rendered.
function hideShortsByAriaLabel(root) {
  eachMatch(root, '[aria-label*="Shorts"]', (el) => {
    const container = el.closest("ytd-rich-item-renderer");
    if (!container || container.hasAttribute(INLINE_HIDE_ATTR)) return;
    container.setAttribute(INLINE_HIDE_ATTR, "1");
    container.style.display = "none";
  });
}

// Hides the Shorts search chip by checking the chip label text instead of the tag name.
function hideShortsChipByLabel(root) {
  eachMatch(root, "yt-chip-cloud-chip-renderer", (chip) => {
    if (chip.hasAttribute(INLINE_HIDE_ATTR)) return;

    const label = chip.textContent ? chip.textContent.trim() : "";
    if (label !== "Shorts") return;

    chip.setAttribute(INLINE_HIDE_ATTR, "1");
    chip.style.display = "none";
  });
}

// Hides the Shorts search filter chip by matching the visible label text.
function hideSearchFilterShortsByLabel(root) {
  eachMatch(root, "ytd-search-filter-renderer", (filter) => {
    if (filter.hasAttribute(INLINE_HIDE_ATTR)) return;

    const label = filter.textContent ? filter.textContent.trim() : "";
    if (label !== "Shorts") return;

    filter.setAttribute(INLINE_HIDE_ATTR, "1");
    filter.style.display = "none";
  });
}

function disableMobileAutoplay(root) {
  eachMatch(root, ".ytm-autonav-toggle-button-container", (button) => {
    const isPressed = button.getAttribute("aria-pressed") === "true";
    if (!isPressed) return;
    button.click();
  });
}

function disableDesktopAutoplay(root) {
  eachMatch(root, ".ytp-autonav-toggle-button", (el) => {
    const isChecked = el.getAttribute("aria-checked") === "true";
    if (!isChecked) return;
    el.click();
  });
}

// Hides the in-video end-screen recommendation cards that appear while the
// video is still playing. Hide the .ytp-ce-element div that holds the <a>.
function hideEndCardElements(root) {
  eachMatch(root, "a.ytp-ce-covering-overlay", (overlay) => {
    const card = overlay.closest(".ytp-ce-element") || overlay.parentElement;
    if (!card || card.hasAttribute(ENDCARD_HIDE_ATTR)) return;
    card.setAttribute(ENDCARD_HIDE_ATTR, "1");
    card.style.display = "none";
  });
}

function restoreEndCardElements() {
  document.querySelectorAll(`[${ENDCARD_HIDE_ATTR}]`).forEach((el) => {
    el.removeAttribute(ENDCARD_HIDE_ATTR);
    el.style.display = "";
  });
}

// "1:02:03" / "4:05" → ms; anything else → null.
function parseDurationMs(text) {
  const value = text.trim();
  if (!/^\d+(:\d{2}){1,2}$/.test(value)) return null;
  return (
    value.split(":").reduce((acc, part) => acc * 60 + Number(part), 0) * 1000
  );
}

// Badge markup changes often, so take the first text node in the thumbnail
// that looks like a duration instead of relying on a badge class.
function getTileDurationMs(tile) {
  const area = tile.querySelector(VIDEO_THUMB_SELECTOR) || tile;
  const walker = document.createTreeWalker(area, window.NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const ms = parseDurationMs(walker.currentNode.textContent);
    if (ms !== null) return ms;
  }
  return null;
}

// Tiles nest (e.g. yt-lockup-view-model inside ytd-rich-item-renderer); only
// the outermost one is hidden so grids don't keep empty cells.
function outermostTile(el) {
  let tile = el;
  let parent;
  while ((parent = tile.parentElement?.closest(VIDEO_TILE_SELECTOR))) {
    tile = parent;
  }
  return tile;
}

// Shows a tile only if its duration fits the remaining time. Also checks the
// tile around each root, so a badge rendered after its tile re-evaluates it.
function filterVideosByRemainingTime(root, remainingMs) {
  const tiles = new Set();
  eachMatch(root, VIDEO_TILE_SELECTOR, (tile) =>
    tiles.add(outermostTile(tile)),
  );
  const enclosing = root !== document && root.closest?.(VIDEO_TILE_SELECTOR);
  if (enclosing) tiles.add(outermostTile(enclosing));
  tiles.forEach((tile) => {
    const ms = getTileDurationMs(tile);
    tile.toggleAttribute(TIMER_HIDE_ATTR, ms === null || ms > remainingMs);
  });
}

function restoreTimerHiddenVideos() {
  document.querySelectorAll(`[${TIMER_HIDE_ATTR}]`).forEach((el) => {
    el.removeAttribute(TIMER_HIDE_ATTR);
  });
}

function restoreInlineHiddenElements() {
  document.querySelectorAll(`[${INLINE_HIDE_ATTR}]`).forEach((el) => {
    el.removeAttribute(INLINE_HIDE_ATTR);
    el.style.display = "";
  });
}

function shouldRunDynamicShortsCleanup() {
  return (
    currentSiteId === "youtube" &&
    state.globalEnabled &&
    isFeatureEnabled("YT_SHORTS")
  );
}

function shouldRunDisableAutoplay() {
  return (
    currentSiteId === "youtube" &&
    state.globalEnabled &&
    isFeatureEnabled("YT_DISABLE_AUTOPLAY")
  );
}

function shouldRunHideEndCards() {
  return (
    currentSiteId === "youtube" &&
    state.globalEnabled &&
    isFeatureEnabled("YT_VIDEO_ENDCARD")
  );
}

function shouldRunTimerVideoFilter() {
  return currentSiteId === "youtube" && getTimerRemainingMs() !== null;
}

// Applies the JS-based dynamic rules. When called without roots (init, state
// change, navigation) it scans the whole document; the throttled observer
// passes the set of newly-added nodes so scans stay scoped to what changed.
function applyDynamicRules(roots) {
  const targets = roots && roots.length ? roots : [document];

  if (shouldRunDynamicShortsCleanup()) {
    targets.forEach((root) => {
      hideShortsByAriaLabel(root);
      hideShortsChipByLabel(root);
      hideSearchFilterShortsByLabel(root);
    });
  }

  if (shouldRunDisableAutoplay()) {
    targets.forEach((root) => {
      disableMobileAutoplay(root);
      disableDesktopAutoplay(root);
    });
  }

  if (shouldRunHideEndCards()) {
    targets.forEach((root) => {
      hideEndCardElements(root);
    });
  } else {
    restoreEndCardElements();
  }

  if (shouldRunTimerVideoFilter()) {
    const remainingMs = getTimerRemainingMs();
    targets.forEach((root) => filterVideosByRemainingTime(root, remainingMs));
  } else {
    restoreTimerHiddenVideos();
  }

  if (!shouldRunDynamicShortsCleanup()) {
    restoreInlineHiddenElements();
  }
}

function updateObserverState() {
  const shouldRun =
    shouldRunDynamicShortsCleanup() ||
    shouldRunDisableAutoplay() ||
    shouldRunHideEndCards() ||
    shouldRunTimerVideoFilter();
  if (!shouldRun && isObserverRunning) {
    observer.disconnect();
    isObserverRunning = false;
    if (pendingFrame) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
    }
    pendingRoots.clear();
    return;
  }
  if (shouldRun && !isObserverRunning) {
    observer.observe(document.body, { childList: true, subtree: true });
    isObserverRunning = true;
  }
}

function normalizeIncomingState(incoming) {
  const next = {
    globalEnabled:
      typeof incoming.globalEnabled === "boolean"
        ? incoming.globalEnabled
        : defaults.globalEnabled,
    customRulesEnabled:
      typeof incoming.customRulesEnabled === "boolean"
        ? incoming.customRulesEnabled
        : defaults.customRulesEnabled,
    customRulesText:
      typeof incoming.customRulesText === "string"
        ? incoming.customRulesText
        : defaults.customRulesText,
    sites: cloneSites(defaults.sites),
  };

  const sourceSites = incoming.sites || {};
  Object.keys(SITE_DEFS).forEach((siteId) => {
    const site = SITE_DEFS[siteId];
    const sourceFeatures =
      sourceSites[siteId]?.features ||
      (siteId === SITE_DEFAULT_ID ? incoming.features || {} : {});

    site.featureDefs.forEach((feature) => {
      if (typeof sourceFeatures[feature.id] === "boolean") {
        next.sites[siteId].features[feature.id] = sourceFeatures[feature.id];
      }
    });
  });

  return next;
}

function applyState(nextState) {
  state = normalizeIncomingState(nextState);
  currentSiteId = getCurrentSiteId();
  applyRuleAttributes();
  applyCustomRulesStyle();
  applyGrayscaleStyle();
  applyDynamicRules();
  if (document.body) {
    updateObserverState();
  }
  syncTimer();
}

function loadStateWithVersionReset(callback) {
  chrome.storage.sync.get(
    {
      globalEnabled: defaults.globalEnabled,
      customRulesEnabled: defaults.customRulesEnabled,
      customRulesText: defaults.customRulesText,
      sites: defaults.sites,
      [SETTINGS_VERSION_KEY]: "",
    },
    (stored) => {
      const storedVersion =
        typeof stored[SETTINGS_VERSION_KEY] === "string"
          ? stored[SETTINGS_VERSION_KEY]
          : "";
      if (storedVersion === CURRENT_SETTINGS_VERSION) {
        callback({
          globalEnabled: stored.globalEnabled,
          customRulesEnabled: stored.customRulesEnabled,
          customRulesText: stored.customRulesText,
          features: stored.features,
          sites: stored.sites,
        });
        return;
      }

      const resetState = {
        globalEnabled: defaults.globalEnabled,
        customRulesEnabled: defaults.customRulesEnabled,
        customRulesText: defaults.customRulesText,
        sites: cloneSites(defaults.sites),
        [SETTINGS_VERSION_KEY]: CURRENT_SETTINGS_VERSION,
      };

      chrome.storage.sync.set(resetState, () => {
        callback(resetState);
      });
    },
  );
}

let timerSession = null;
let timerLoaded = false;
let timerIntervalId = 0;
let timerWaiting = false;
let timerBlocked = false;
let timerVideo = null;
let timerNearEnd = false;
let timerMinutes = null;

function timerFeature(suffix) {
  return `${currentSiteId === "youtube" ? "YT" : "INSTA"}_TIMER_${suffix}`;
}

function isTimerOn() {
  return state.globalEnabled && isFeatureEnabled(timerFeature("MODE"));
}

// Remaining ms of today's timer for the current site, or null when no timer is active.
function getTimerRemainingMs() {
  if (!isTimerOn() || !timerSession) return null;
  return Math.max(0, timerSession.limitMs - timerSession.usedMs);
}

function localDay() {
  return new Date().toLocaleDateString("en-CA");
}

function todaySession(all) {
  const session = all?.[currentSiteId];
  return session && session.day === localDay() ? session : null;
}

function loadTimer() {
  chrome.storage.local.get(TIMER_KEY, (stored) => {
    timerSession = todaySession(stored[TIMER_KEY]);
    timerLoaded = true;
    syncTimer();
  });
}

function writeTimerSession(all, session) {
  chrome.storage.local.set({
    [TIMER_KEY]: { ...all, [currentSiteId]: session },
  });
}

// Each tab adds only the time since the last tick of any tab, so open tabs don't count faster.
function timerTick() {
  chrome.storage.local.get(TIMER_KEY, (stored) => {
    const session = todaySession(stored[TIMER_KEY]);
    if (!session) {
      timerSession = null;
      syncTimer();
      return;
    }
    if (session.usedMs >= session.limitMs) return;
    const now = Date.now();
    session.usedMs += Math.min(
      Math.max(now - session.lastTickAt, 0),
      TIMER_MAX_TICK_MS,
    );
    session.lastTickAt = now;
    writeTimerSession(stored[TIMER_KEY], session);
  });
}

function pauseVideos() {
  document.querySelectorAll("video").forEach((video) => video.pause());
}

function blockTimer() {
  timerBlocked = true;
  syncTimer();
}

// Prompt/block: keep videos paused. Waiting for expiry: block when the playing
// video ends, pauses, wraps around, or another video plays.
function onTimerMedia(event) {
  const video = event.target;
  if (!(video instanceof window.HTMLVideoElement)) return;
  if (!timerSession || timerBlocked) {
    if (event.type === "play") video.pause();
    return;
  }
  if (!timerWaiting) return;
  if (video !== timerVideo) {
    if (event.type === "play") blockTimer();
    return;
  }
  if (event.type === "pause" || event.type === "ended") {
    blockTimer();
  } else if (event.type === "timeupdate") {
    if (video.currentTime > video.duration - 2) timerNearEnd = true;
    else if (timerNearEnd && video.currentTime < 2) blockTimer();
  }
}

function submitTimerPrompt(form) {
  const raw = form.querySelector("input").value.trim();
  const minutes = Number(raw);
  if (!/^\d+$/.test(raw) || minutes < 1 || minutes > 120) {
    form.querySelector(".ff-timer-error").textContent =
      "Enter a whole number from 1 to 120.";
    return;
  }
  chrome.storage.local.get(TIMER_KEY, (stored) => {
    writeTimerSession(stored[TIMER_KEY], {
      day: localDay(),
      limitMs: minutes * 60000,
      usedMs: 0,
      lastTickAt: Date.now(),
    });
  });
}

function setTimerOverlay(kind) {
  let overlay = document.getElementById("ff-timer-overlay");
  if (overlay && overlay.dataset.kind === kind) return;
  overlay?.remove();
  if (!kind) return;

  overlay = document.createElement("div");
  overlay.id = "ff-timer-overlay";
  overlay.dataset.kind = kind;
  if (kind === "blocked") {
    overlay.textContent = "Time's up — see you tomorrow";
  } else {
    overlay.innerHTML = `<form class="ff-timer-form" novalidate>
      <label>How many minutes do you want to use this site today?
        <input type="number" min="1" max="120" step="1" />
      </label>
      <button type="submit">Start</button>
      <div class="ff-timer-error"></div>
    </form>`;
    overlay.firstElementChild.addEventListener("submit", (event) => {
      event.preventDefault();
      submitTimerPrompt(event.currentTarget);
    });
  }
  document.body.appendChild(overlay);
  overlay.querySelector("input")?.focus();
}

function setTimerBadge(text) {
  let badge = document.getElementById("ff-timer-badge");
  if (text === null) {
    badge?.remove();
    return;
  }
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "ff-timer-badge";
    document.body.appendChild(badge);
  }
  badge.textContent = text;
}

// Reconciles overlays, badge, interval and media listeners with the current
// settings and session.
function syncTimer() {
  if (!document.body || !timerLoaded) return;

  if (!isTimerOn() || !timerSession) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = 0;
    timerWaiting = timerBlocked = false;
    timerVideo = null;
    if (timerMinutes !== null) {
      timerMinutes = null;
      applyDynamicRules();
      updateObserverState();
    }
    setTimerBadge(null);
    if (isTimerOn()) {
      TIMER_MEDIA_EVENTS.forEach((type) =>
        document.addEventListener(type, onTimerMedia, true),
      );
      setTimerOverlay("prompt");
      pauseVideos();
    } else {
      TIMER_MEDIA_EVENTS.forEach((type) =>
        document.removeEventListener(type, onTimerMedia, true),
      );
      setTimerOverlay(null);
    }
    return;
  }

  TIMER_MEDIA_EVENTS.forEach((type) =>
    document.addEventListener(type, onTimerMedia, true),
  );
  if (!timerIntervalId) timerIntervalId = window.setInterval(timerTick, 1000);

  const remaining = getTimerRemainingMs();
  if (remaining > 0) {
    timerWaiting = timerBlocked = false;
  } else if (!timerWaiting && !timerBlocked) {
    timerVideo =
      Array.from(document.querySelectorAll("video")).find(
        (video) => !video.paused && !video.ended,
      ) || null;
    if (timerVideo) {
      timerVideo.loop = false;
      timerNearEnd = false;
      timerWaiting = true;
    } else {
      timerBlocked = true;
    }
  }

  setTimerOverlay(timerBlocked ? "blocked" : null);
  if (timerBlocked) pauseVideos();

  const minutes = Math.floor(remaining / 60000);
  setTimerBadge(
    !timerBlocked && isFeatureEnabled(timerFeature("SHOW_REMAINING"))
      ? `Time left: ${minutes} min`
      : null,
  );
  if (minutes !== timerMinutes) {
    timerMinutes = minutes;
    applyDynamicRules();
    updateObserverState();
  }
}

function init() {
  if (initialized) return;
  initialized = true;

  loadStateWithVersionReset((storedState) => {
    applyState(storedState);
    loadTimer();
    if (!document.body) return;
    updateObserverState();
  });
}

document.addEventListener("DOMContentLoaded", init, { once: true });
if (document.readyState !== "loading") {
  init();
}

document.addEventListener("yt-navigate-finish", () => {
  applyDynamicRules();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[TIMER_KEY]) {
    timerSession = todaySession(changes[TIMER_KEY].newValue);
    syncTimer();
    return;
  }
  if (area !== "sync") return;
  const hasRelevantChange =
    Object.prototype.hasOwnProperty.call(changes, "globalEnabled") ||
    Object.prototype.hasOwnProperty.call(changes, "customRulesEnabled") ||
    Object.prototype.hasOwnProperty.call(changes, "customRulesText") ||
    Object.prototype.hasOwnProperty.call(changes, "features") ||
    Object.prototype.hasOwnProperty.call(changes, "sites");
  if (!hasRelevantChange) return;

  chrome.storage.sync.get(
    {
      globalEnabled: defaults.globalEnabled,
      customRulesEnabled: defaults.customRulesEnabled,
      customRulesText: defaults.customRulesText,
      sites: defaults.sites,
    },
    (storedState) => {
      applyState(storedState);
    },
  );
});

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "FF_STATE_UPDATE" && msg.state) {
    applyState(msg.state);
  }
});
