(() => {
  "use strict";

  // ---- ADD NEW GAMES HERE ----
  // path: folder containing that game's index.html
  // thumb: optional image path; omit or leave "" to use the placeholder
  // color: optional placeholder background if no thumb (any CSS color/gradient)
  // emoji: optional fallback glyph shown on the placeholder
  // shuffle: false keeps a tile on Home and excludes it from Shuffle mode.
  const games = [
    { title: "Sort Stack",              path: "sort-stack/",              thumb: "", color: "linear-gradient(135deg,#ff6b6b,#c0392b)", emoji: "🧱" },
    { title: "Slide Match",             path: "slide-match/",             thumb: "", color: "linear-gradient(135deg,#8e6bff,#5b3fd9)", emoji: "🧩" },
    { title: "Lane Chomper",            path: "lane-chomper/",            thumb: "", color: "linear-gradient(135deg,#f39c12,#d68910)", emoji: "◀◀", iconColor: "#ffffff" },
    { title: "Constellation Connections", path: "constellation-game/",     thumb: "", color: "linear-gradient(135deg,#1abc9c,#0d5c4a)", emoji: "⭐", shuffle: false },
    { title: "Learn Morse Code",        path: "learn-morse-code/",        thumb: "", color: "linear-gradient(135deg,#e74c3c,#c0392b)", emoji: "📡", shuffle: false },
    { title: "Tangle Match",            path: "tangle-match/",            thumb: "", color: "linear-gradient(135deg,#e056fd,#9b2fae)", emoji: "🪢" },
    { title: "Loop Organizer",          path: "loop-organizer/",          thumb: "", color: "linear-gradient(135deg,#2ecc71,#1a7f4a)", emoji: "🔁" },
    { title: "Greebledoku",             path: "greebledoku/",             thumb: "", color: "linear-gradient(135deg,#636e72,#2d3436)", emoji: "👾" },
    { title: "Word Tile Finder",       path: "word-tile-finder/",       thumb: "", color: "linear-gradient(135deg,#3979c9,#244489)", emoji: "🔤" },
    { title: "Hanging Shapes Sort",    path: "hanging-shapes-sort/",    thumb: "", color: "linear-gradient(135deg,#16a6a1,#3155a6)", emoji: "🔷" },
    { title: "Word Tree",              path: "word-tree/",              thumb: "", color: "linear-gradient(135deg,#38a878,#1c6583)", emoji: "🌳" },
    { title: "Web Weaver",             path: "web-weaver/",             thumb: "", color: "linear-gradient(135deg,#8161a8,#352753)", emoji: "🕸️" },
    { title: "Pixel Gem Sort",         path: "pixel-gem-sort/",         thumb: "", color: "linear-gradient(135deg,#aa7cdd,#4c4d9d)", emoji: "💎" },
    { title: "Slide Marble",           path: "slide-marble/",           thumb: "", color: "linear-gradient(135deg,#479ec2,#45558d)", emoji: "🔵" },
  ];

  const root = new URL('.', document.currentScript.src);
  const eligibleGames = games.filter(game => game.shuffle !== false);
  const currentPath = location.pathname.replace(/\/index\.html$/, '/');
  const currentGame = eligibleGames.find(game => new URL(game.path, root).pathname === currentPath);
  const preferenceKey = 'giddygames.shuffle.enabled';
  const remainingKey = 'giddygames.shuffle.remaining';
  const advanceDelay = 2200;
  let pending;
  let navigating = false;

  function isEnabled() {
    try {
      return localStorage.getItem(preferenceKey) === 'true';
    } catch {
      return false;
    }
  }

  function setEnabled(enabled) {
    if (isEnabled() === enabled) return;
    try {
      localStorage.setItem(preferenceKey, String(enabled));
      sessionStorage.removeItem(remainingKey);
    } catch {
      // Storage can be blocked by the browser.
    }
  }

  function readRemaining() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(remainingKey));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function nextGame(beforeLeaving) {
    if (!isEnabled()) return false;
    if (navigating) return true;

    const choices = eligibleGames.filter(game => game !== currentGame).map(game => game.path);
    const remaining = readRemaining().filter(path => choices.includes(path));
    const pool = remaining.length ? remaining : choices;
    if (!pool.length) return false;

    const [next] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    beforeLeaving?.();
    try {
      sessionStorage.setItem(remainingKey, JSON.stringify(pool));
    } catch {
      // Shuffle can still pick a different game without remembering the cycle.
    }
    navigating = true;
    location.assign(new URL(next, root));
    return true;
  }

  function afterLevel(button, stillComplete, beforeLeaving) {
    if (!isEnabled() || pending?.button === button || navigating) return;
    pending?.cancel();

    const originalText = button.textContent;
    button.textContent = 'Next Game';

    function cancel() {
      clearTimeout(timer);
      button.removeEventListener('click', advance, true);
      button.textContent = originalText;
      pending = null;
    }

    function advance(event) {
      cancel();
      if (stillComplete() && nextGame(beforeLeaving) && event) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    const timer = setTimeout(advance, advanceDelay);
    button.addEventListener('click', advance, true);
    pending = { button, cancel };
  }

  function availableHeight(height = window.innerHeight) {
    const reserved = document.documentElement.style.getPropertyValue('--giddy-skip-space');
    return height - (parseFloat(reserved) || 0);
  }

  function mountSkipButton() {
    const style = document.createElement('style');
    style.textContent = `
      #giddy-skip-game {
        position: fixed;
        right: max(12px, env(safe-area-inset-right));
        bottom: max(12px, env(safe-area-inset-bottom));
        z-index: 13000;
        box-sizing: border-box;
        min-height: 44px;
        padding: 8px 12px;
        border: 1px solid #758094;
        border-radius: 8px;
        background: #181c26;
        color: #fff;
        font: 700 13px/1.25 system-ui, sans-serif;
        white-space: nowrap;
        cursor: pointer;
        box-shadow: 0 2px 8px #0006;
      }
      #giddy-skip-game[hidden] { display: none; }
      #giddy-skip-game:focus-visible { outline: 2px solid #95bdff; outline-offset: 2px; }
    `;
    document.head.append(style);

    const skip = document.createElement('button');
    skip.id = 'giddy-skip-game';
    skip.type = 'button';
    skip.textContent = 'Skip Game';
    skip.addEventListener('click', () => {
      if (nextGame()) pending?.cancel();
    });

    const narrowScreen = window.matchMedia('(max-width: 480px) and (orientation: portrait)');
    const documentRoot = document.documentElement;
    const rootStyle = documentRoot.style;
    function updateLayout() {
      skip.hidden = !isEnabled();
      const space = !skip.hidden && narrowScreen.matches
        ? skip.offsetHeight + parseFloat(getComputedStyle(skip).bottom) + 8 + 'px'
        : '';
      if (rootStyle.getPropertyValue('--giddy-skip-space') === space) return false;
      rootStyle.setProperty('--giddy-skip-space', space);
      documentRoot.toggleAttribute('data-giddy-skip-dock', Boolean(space));
      return true;
    }

    function refreshLayout() {
      if (updateLayout()) window.dispatchEvent(new Event('resize'));
    }

    document.body.append(skip);
    refreshLayout();
    window.addEventListener('resize', updateLayout, true);
    window.addEventListener('pageshow', refreshLayout);
    window.addEventListener('storage', refreshLayout);
  }

  window.addEventListener('pagehide', () => pending?.cancel());
  window.addEventListener('pageshow', () => { navigating = false; });
  window.addEventListener('storage', () => {
    if (!isEnabled()) pending?.cancel();
  });
  window.GiddyShuffle = { games, isEnabled, setEnabled, nextGame, afterLevel, availableHeight };
  if (currentGame && eligibleGames.length > 1) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountSkipButton, { once: true });
    } else {
      mountSkipButton();
    }
  }
})();
