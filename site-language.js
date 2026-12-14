function bindBonixLanguage(render, currentLanguage) {
  const storageKey = 'bonix-lang';

  function savedLanguage() {
    try {
      const lang = window.localStorage.getItem(storageKey);
      return lang === 'en' || lang === 'zh' ? lang : null;
    } catch (_) {
      return null;
    }
  }

  function applyLanguage(lang) {
    if (lang === currentLanguage) return;
    document.documentElement.lang = lang;
    render(lang);
    currentLanguage = lang;
  }

  applyLanguage(savedLanguage() || 'en');

  // A page restored from browser history may still show an earlier choice.
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    const lang = savedLanguage();
    if (lang) applyLanguage(lang);
  });

  return function (lang) {
    applyLanguage(lang);
    try {
      window.localStorage.setItem(storageKey, lang);
    } catch (_) {
      // The language switch still works on this page without storage.
    }
  };
}
