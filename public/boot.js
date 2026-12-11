(function () {
  try {
    var registry = __THEME_REGISTRY__;
    var KEY = 'swiftshare:theme:v2';
    var stored = null;

    try {
      var raw = localStorage.getItem(KEY);
      stored = raw ? JSON.parse(raw) : null;
    } catch (e) {}

    if (!stored) {
      try {
        var rawTheme = localStorage.getItem('swiftshare_theme');
        var rawMode = localStorage.getItem('swiftshare_theme_mode');
        var rawSettings = localStorage.getItem('swiftshare_settings');
        if (rawTheme || rawMode || rawSettings) {
          var parsedTheme = null;
          try { parsedTheme = rawTheme ? JSON.parse(rawTheme) : null; } catch (e) { parsedTheme = rawTheme; }
          var parsedSettings = null;
          try { parsedSettings = rawSettings ? JSON.parse(rawSettings) : null; } catch (e) {}

          var hasManual = Boolean(parsedTheme && registry.themes.some(function (t) { return t.id === parsedTheme; }));
          var isRandom = (parsedSettings && typeof parsedSettings.randomTheme === 'boolean')
            ? parsedSettings.randomTheme
            : !hasManual;
          var targetTheme = hasManual ? parsedTheme : (rawMode === 'light' ? 'sunrise' : 'sunset');
          var matched = registry.themes.find(function (t) { return t.id === targetTheme; }) || registry.themes[0];

          stored = {
            v: 2,
            mode: matched.mode,
            random: isRandom,
            theme: matched.id,
            last: {}
          };
          stored.last[matched.mode] = matched.id;

          localStorage.removeItem('swiftshare_theme');
          localStorage.removeItem('swiftshare_theme_mode');
        }
      } catch (e) {}
    }

    var defaultMode = registry.default.mode || 'dark';
    var defaultRandom = registry.default.random !== false;

    if (!stored || typeof stored !== 'object') {
      var defTheme = defaultMode === 'light' ? 'sunrise' : 'sunset';
      stored = {
        v: 2,
        mode: defaultMode,
        random: defaultRandom,
        theme: defTheme,
        last: {}
      };
      stored.last[defaultMode] = defTheme;
    }

    var themeObj = registry.themes.find(function (t) { return t.id === stored.theme; });
    if (!themeObj) {
      var fbId = stored.mode === 'light' ? 'sunrise' : 'sunset';
      themeObj = registry.themes.find(function (t) { return t.id === fbId; }) || registry.themes[0];
    }
    stored.mode = themeObj.mode;
    stored.theme = themeObj.id;
    if (typeof stored.random !== 'boolean') stored.random = defaultRandom;
    if (!stored.last) stored.last = {};
    stored.last[stored.mode] = stored.theme;

    if (stored.random) {
      var pool = registry.themes.filter(function (t) { return t.mode === stored.mode; });
      var lastId = stored.last[stored.mode];
      var candidates = pool.length > 1 ? pool.filter(function (t) { return t.id !== lastId; }) : pool;
      if (candidates.length === 0) candidates = pool;
      var picked = candidates[Math.floor(Math.random() * candidates.length)];
      stored.theme = picked.id;
      stored.mode = picked.mode;
      stored.last[picked.mode] = picked.id;
      themeObj = picked;
    }

    try {
      localStorage.setItem(KEY, JSON.stringify(stored));
    } catch (e) {}

    var html = document.documentElement;
    html.setAttribute('data-theme', themeObj.id);
    html.setAttribute('data-mode', themeObj.mode);
    html.style.colorScheme = themeObj.mode;
    html.style.backgroundColor = themeObj.boot.bg;
    html.style.color = themeObj.boot.text;

    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeObj.boot.themeColor);
    }

    html.classList.add('no-theme-transition');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        html.classList.remove('no-theme-transition');
      });
    });

    window.__SS_THEME__ = {
      theme: themeObj.id,
      mode: themeObj.mode,
      random: stored.random,
      prefs: stored
    };
  } catch (err) {
    document.documentElement.setAttribute('data-theme', 'sunset');
    document.documentElement.setAttribute('data-mode', 'dark');
    document.documentElement.style.colorScheme = 'dark';
    document.documentElement.style.backgroundColor = '#0C0502';
    document.documentElement.style.color = '#FDF3E8';
  }

  function applyReducedMotion() {
    try {
      if (!document.body) return;
      var settingsRaw = localStorage.getItem('swiftshare_settings');
      var settings = settingsRaw ? JSON.parse(settingsRaw) : null;
      var reducedMotion = false;
      if (settings && typeof settings.reducedMotion === 'boolean') {
        reducedMotion = settings.reducedMotion;
      } else {
        reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
      if (reducedMotion) {
        document.body.classList.add('reduce-motion');
      }
    } catch (e) {}
  }

  if (document.body) {
    applyReducedMotion();
  } else {
    document.addEventListener('DOMContentLoaded', applyReducedMotion);
  }
})();
