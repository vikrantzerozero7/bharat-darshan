/* ============================================================
   Bharat Darshan — PWA registration (invisible by design)
   Registers the service worker and captures the install prompt.
   No banner / modal is ever shown automatically.
   ============================================================ */
(function () {
  'use strict';

  var deferred = null;

  function emit(name) {
    try {
      window.dispatchEvent(new CustomEvent(name));
    } catch (e) { /* very old browser — ignore */ }
  }

  /* Public, tiny API — safe to call even when nothing is supported. */
  window.bdInstallPrompt = {
    available: function () { return !!deferred; },
    prompt: function () {
      var event = deferred;
      if (!event) return Promise.resolve(false);
      deferred = null;
      try {
        event.prompt();
      } catch (e) {
        return Promise.resolve(false);
      }
      if (!event.userChoice) return Promise.resolve(true);
      return event.userChoice.then(function (choice) {
        return !!(choice && choice.outcome === 'accepted');
      }).catch(function () { return false; });
    }
  };

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferred = event;
    emit('bd:pwa-available');
  });

  window.addEventListener('appinstalled', function () { deferred = null; });

  /* Optional hook: site code can fire bd:install-app from its own UI. */
  window.addEventListener('bd:install-app', function () {
    window.bdInstallPrompt.prompt();
  });

  /* file:// has no service workers — stay silent, no console errors. */
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;

  try {
    navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
  } catch (e) { /* ignore */ }
})();
