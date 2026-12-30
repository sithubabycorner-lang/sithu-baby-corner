/* Shared short-lived cache for SBC Management homepage introductions and photos. */
(function () {
  'use strict';
  var KEY = 'sbc_home_intro_cache_v1';
  var TTL = 5 * 60 * 1000;
  var pending = null;

  function readCache() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      return saved && saved.payload && saved.savedAt ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function fetchFresh() {
    if (pending) return pending;
    pending = fetch('/api/homeintro', {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    }).then(function (response) {
      if (!response.ok) throw new Error('SBC Management homepage data request failed: HTTP ' + response.status);
      return response.json();
    }).then(function (payload) {
      if (!payload || payload.success === false) throw new Error('SBC Management returned an unsuccessful homepage response.');
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), payload: payload }));
      } catch (error) {}
      return payload;
    }).finally(function () {
      pending = null;
    });
    return pending;
  }

  window.sbcGetHomeIntroData = function () {
    var cached = readCache();
    if (cached && Date.now() - cached.savedAt < TTL) {
      return Promise.resolve(cached.payload);
    }
    return fetchFresh().catch(function (error) {
      if (cached && cached.payload) {
        console.warn('Using previously saved SBC homepage data:', error);
        return cached.payload;
      }
      throw error;
    });
  };
})();
