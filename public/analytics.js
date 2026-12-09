/* InTellMe — strict opt-in measurement.
   Nothing from googletagmanager.com is loaded and no gtag call is made until
   the visitor explicitly chooses Allow. Decline stores the choice and loads
   nothing. Stored choices are honoured on later visits and can be changed any
   time from the footer "Cookie preferences" control.
   Nothing here is required for the page to render or work. */
(function () {
  'use strict';
  var ID = 'G-V8HDM5XF8J';
  var KEY = 'intellme.consent';
  var SCRIPT_ID = 'truvector-ga4-script';
  var OPEN_EVENT = 'truvector:open-analytics-consent';

  function getStorage() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }

  function readConsent() {
    var storage = getStorage();
    if (!storage) return null;
    try {
      var value = storage.getItem(KEY);
      return value === 'granted' || value === 'denied' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function writeConsent(value) {
    var storage = getStorage();
    if (!storage) return false;
    try {
      storage.setItem(KEY, value);
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearAnalyticsCookies() {
    var host = window.location.hostname || '';
    var parts = host.split('.');
    var domains = ['', host];
    if (parts.length >= 2) {
      domains.push('.' + parts.slice(-2).join('.'));
    }
    var cookies = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < cookies.length; i++) {
      var name = cookies[i].split('=')[0].trim();
      if (!name || (name.indexOf('_ga') !== 0 && name !== '_gid')) continue;
      for (var j = 0; j < domains.length; j++) {
        var domainAttr = domains[j] ? '; domain=' + domains[j] : '';
        document.cookie =
          name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domainAttr + '; SameSite=Lax';
      }
    }
  }

  function loadAnalytics() {
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
    var gtag = window.gtag;
    if (document.getElementById(SCRIPT_ID)) {
      gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'granted'
      });
      return;
    }
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
      functionality_storage: 'granted',
      security_storage: 'granted'
    });
    gtag('set', 'ads_data_redaction', true);
    gtag('set', 'url_passthrough', false);
    gtag('js', new Date());
    gtag('config', ID, { anonymize_ip: true, allow_google_signals: false });

    var s = document.createElement('script');
    s.id = SCRIPT_ID;
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  function disableAnalytics() {
    window['ga-disable-' + ID] = true;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied'
      });
    }
    clearAnalyticsCookies();
  }

  function syncBodyOffset() {
    if (!document.body) return;
    var bar = document.getElementById('consent-bar');
    if (bar) {
      document.body.style.paddingBottom = bar.offsetHeight + 'px';
    } else {
      document.body.style.paddingBottom = '';
    }
  }

  function removeBar() {
    var bar = document.getElementById('consent-bar');
    if (bar) bar.remove();
    syncBodyOffset();
  }

  var currentChoice = readConsent();

  function choose(value) {
    currentChoice = value;
    writeConsent(value);
    if (value === 'granted') {
      loadAnalytics();
    } else {
      disableAnalytics();
    }
    removeBar();
  }

  function renderBar(showCurrentSetting) {
    if (!document.body) return;
    var existing = document.getElementById('consent-bar');
    if (existing) existing.remove();

    var statusNote = '';
    if (showCurrentSetting && currentChoice !== null) {
      statusNote =
        ' Current setting: ' + (currentChoice === 'granted' ? 'Allowed' : 'Declined') + '.';
    }

    var bar = document.createElement('div');
    bar.id = 'consent-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Measurement consent');
    bar.innerHTML =
      '<p>Measurement is off until you allow it. Decline keeps Google Analytics off. ' +
      '<a href="https://www.intellmesi.com/privacy" rel="noopener">Privacy</a>.' +
      statusNote +
      '</p>' +
      '<div class="consent-bar__actions">' +
      '<button type="button" class="btn btn--secondary" data-consent="denied">Decline</button>' +
      '<button type="button" class="btn btn--primary" data-consent="granted">Allow</button>' +
      '</div>';
    bar.addEventListener('click', function (e) {
      var target = e.target;
      var button = target && target.closest ? target.closest('[data-consent]') : null;
      if (button) choose(button.getAttribute('data-consent'));
    });
    document.body.appendChild(bar);
    syncBodyOffset();
  }

  function openPreferences() {
    renderBar(true);
    var bar = document.getElementById('consent-bar');
    var firstButton = bar ? bar.querySelector('button[data-consent]') : null;
    if (firstButton) firstButton.focus();
  }

  function init() {
    if (currentChoice === 'granted') {
      loadAnalytics();
    } else if (currentChoice === null) {
      renderBar(false);
    }

    document.addEventListener('click', function (e) {
      var target = e.target;
      var trigger = target && target.closest ? target.closest('[data-open-consent]') : null;
      if (trigger) {
        e.preventDefault();
        openPreferences();
      }
    });
    window.addEventListener(OPEN_EVENT, openPreferences);
    window.addEventListener('resize', syncBodyOffset);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
