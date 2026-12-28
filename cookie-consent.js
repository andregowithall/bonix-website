(function () {
  'use strict';

  var CONSENT_KEY = 'bonix-cookie-consent';
  var GOOGLE_ANALYTICS_ID = 'G-XERNC4ZQ1J';
  var ANALYTICS_DISABLED = 'ga-disable-' + GOOGLE_ANALYTICS_ID;
  var isProductionSite = /^(www\.)?bonixmfg\.com$/i.test(window.location.hostname);
  var consent = null;
  var analyticsScript = null;

  try {
    consent = window.localStorage.getItem(CONSENT_KEY);
  } catch (error) {
    // If storage is unavailable, keep analytics disabled until the user accepts.
  }

  function clearAnalyticsCookies() {
    var analyticsCookieName = /^_ga(?:_|$)|^_gid$|^_gat(?:_|$)|^_gac_/;
    var cookieNames = document.cookie.split(';').map(function (cookie) {
      return cookie.trim().split('=')[0];
    }).filter(function (name) {
      return analyticsCookieName.test(name);
    });
    var hostParts = window.location.hostname.split('.');
    var domains = [null, window.location.hostname];

    while (hostParts.length > 1) {
      domains.push('.' + hostParts.join('.'));
      hostParts.shift();
    }

    cookieNames.forEach(function (name) {
      domains.forEach(function (domain) {
        var domainAttribute = domain ? '; domain=' + domain : '';
        document.cookie = name + '=; max-age=0; path=/' + domainAttribute + '; samesite=lax';
      });
    });
  }

  function requestAnalyticsScript(canRetry) {
    if (consent !== 'accepted' || analyticsScript) return;
    var script = document.createElement('script');
    script.async = true;
    script.onerror = function () {
      script.remove();
      analyticsScript = null;
      if (canRetry) {
        window.setTimeout(function () { requestAnalyticsScript(false); }, 1000);
      }
    };
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ANALYTICS_ID;
    analyticsScript = script;
    document.head.appendChild(script);
  }

  function loadAnalytics() {
    if (!isProductionSite) return;
    if (!window.__bonixAnalyticsStarted) {
      window.__bonixAnalyticsStarted = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GOOGLE_ANALYTICS_ID);
    }
    requestAnalyticsScript(true);
  }

  function applyConsent(value) {
    consent = value;
    window[ANALYTICS_DISABLED] = !isProductionSite || consent !== 'accepted';
    if (consent === 'accepted') loadAnalytics();
    if (consent === 'declined') clearAnalyticsCookies();
  }

  function getLanguage() {
    return document.documentElement.lang.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  window.bonixTrackEvent = function (eventName, parameters) {
    if (!isProductionSite || consent !== 'accepted' || typeof window.gtag !== 'function') return false;
    window.gtag('event', eventName, parameters || {});
    return true;
  };

  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[href]') : null;
    if (!link) return;

    var entryPoint = link.getAttribute('data-bonix-entry-point');
    if (entryPoint) {
      window.bonixTrackEvent('products_inquiry_entry_click', {
        entry_point: entryPoint,
        language: getLanguage()
      });
    }

    var destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }

    var emailEntry = link.getAttribute('data-bonix-email-entry');
    if (destination.protocol === 'mailto:' && emailEntry) {
      window.bonixTrackEvent('email_inquiry_click', {
        entry_point: emailEntry,
        language: getLanguage()
      });
      return;
    }

    if (destination.hostname !== 'wa.me') return;

    window.bonixTrackEvent('whatsapp_click', {
      cta_location: link.getAttribute('data-bonix-whatsapp-entry') || 'other',
      language: getLanguage()
    });
  });

  applyConsent(consent);

  window.addEventListener('storage', function (event) {
    if (event.key === CONSENT_KEY || event.key === null) applyConsent(event.newValue);
  });

  var banner = document.getElementById('cookie-banner');
  if (!banner) return;

  var acceptButton = document.getElementById('cookie-accept');
  var declineButton = document.getElementById('cookie-decline');
  var settingsButton = document.querySelector('[data-bonix-cookie-settings]');
  var openedFromSettings = false;

  function showBanner(fromSettings) {
    openedFromSettings = fromSettings;
    banner.hidden = false;
    banner.classList.add('show');
    banner.setAttribute('aria-label', getLanguage() === 'zh' ? 'Cookie 设置' : 'Cookie settings');
    if (settingsButton) settingsButton.setAttribute('aria-expanded', 'true');
    if (fromSettings && declineButton) declineButton.focus();
  }

  function hideBanner() {
    banner.classList.remove('show');
    banner.hidden = true;
    if (settingsButton) {
      settingsButton.setAttribute('aria-expanded', 'false');
      if (openedFromSettings) settingsButton.focus();
    }
    openedFromSettings = false;
  }

  if (consent !== 'accepted' && consent !== 'declined') {
    window.setTimeout(function () {
      if (banner.hidden && consent !== 'accepted' && consent !== 'declined') showBanner(false);
    }, 900);
  }

  function dismiss(value) {
    applyConsent(value);
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (error) {
      // The current choice still applies to this page if storage is unavailable.
    }
    hideBanner();
  }

  if (acceptButton) acceptButton.addEventListener('click', function () { dismiss('accepted'); });
  if (declineButton) declineButton.addEventListener('click', function () { dismiss('declined'); });
  if (settingsButton) settingsButton.addEventListener('click', function () { showBanner(true); });
  banner.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && openedFromSettings) hideBanner();
  });
  new MutationObserver(function () {
    banner.setAttribute('aria-label', getLanguage() === 'zh' ? 'Cookie 设置' : 'Cookie settings');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
