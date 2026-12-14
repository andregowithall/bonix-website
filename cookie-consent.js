(function () {
  'use strict';

  var CONSENT_KEY = 'bonix-cookie-consent';
  var GOOGLE_ANALYTICS_ID = 'G-XERNC4ZQ1J';
  var consent = null;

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
    if (consent !== 'accepted') return;
    var script = document.createElement('script');
    script.async = true;
    script.onerror = function () {
      script.remove();
      if (canRetry) {
        window.setTimeout(function () { requestAnalyticsScript(false); }, 1000);
      }
    };
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ANALYTICS_ID;
    document.head.appendChild(script);
  }

  function loadAnalytics() {
    if (window.__bonixAnalyticsStarted) return;
    window.__bonixAnalyticsStarted = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GOOGLE_ANALYTICS_ID);
    requestAnalyticsScript(true);
  }

  function getLanguage() {
    return document.documentElement.lang.toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  window.bonixTrackEvent = function (eventName, parameters) {
    if (consent !== 'accepted' || typeof window.gtag !== 'function') return false;
    window.gtag('event', eventName, parameters || {});
    return true;
  };

  function getWhatsAppCtaLocation(link) {
    if (link.closest('.products-mobile-actions')) return 'products_mobile_actions';
    if (link.classList.contains('quote-btn') || link.classList.contains('nav-cta')) return 'header_quote';
    if (link.classList.contains('btn-wa')) return 'hero_whatsapp';
    if (link.classList.contains('cmethod')) return 'contact_method';
    if (link.id === 'mc1') return 'mobile_cta';
    if (link.closest('footer')) return 'footer';
    return 'other';
  }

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

    try {
      if (new URL(link.href, window.location.href).hostname !== 'wa.me') return;
    } catch (error) {
      return;
    }

    window.bonixTrackEvent('whatsapp_click', {
      cta_location: getWhatsAppCtaLocation(link),
      language: getLanguage()
    });
  });

  if (consent === 'accepted') loadAnalytics();
  if (consent === 'declined') clearAnalyticsCookies();

  var banner = document.getElementById('cookie-banner');
  if (!banner) return;

  if (consent !== 'accepted' && consent !== 'declined') {
    window.setTimeout(function () { banner.classList.add('show'); }, 900);
  }

  function dismiss(value) {
    consent = value;
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (error) {
      // The current choice still applies to this page if storage is unavailable.
    }
    if (value === 'accepted') loadAnalytics();
    if (value === 'declined') clearAnalyticsCookies();
    banner.classList.remove('show');
    window.setTimeout(function () { banner.remove(); }, 420);
  }

  var acceptButton = document.getElementById('cookie-accept');
  var declineButton = document.getElementById('cookie-decline');
  if (acceptButton) acceptButton.addEventListener('click', function () { dismiss('accepted'); });
  if (declineButton) declineButton.addEventListener('click', function () { dismiss('declined'); });
})();
