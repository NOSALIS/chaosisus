(function () {
  "use strict";
  if (!("serviceWorker" in navigator)) return;

  var script = document.currentScript;
  var swUrl = (script && script.getAttribute("data-sw")) || "/sw.js";
  var scope = (script && script.getAttribute("data-scope")) || "/";
  var RELOAD_KEY = "chaos-sw-reloaded-at";
  var RELOAD_COOLDOWN_MS = 15000;
  var UPDATE_MIN_INTERVAL_MS = 60000;
  var PERIODIC_CHECK_MS = 60 * 60 * 1000;

  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;
  var pendingReload = false;
  var deferTimer = null;
  var lastCheck = 0;

  function isAudioPlaying() {
    try {
      var cur = window.screamoPlayer && window.screamoPlayer.current;
      return !!(cur && (cur.state === "playing" || cur.state === "loading"));
    } catch (e) {
      return false;
    }
  }

  function canReloadNow() {
    try {
      var prev = Number(window.sessionStorage.getItem(RELOAD_KEY) || "0");
      if (prev && Date.now() - prev < RELOAD_COOLDOWN_MS) return false;
      window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch (e) {}
    return true;
  }

  function triggerReload() {
    if (reloading) return;
    if (isAudioPlaying()) {
      pendingReload = true;
      if (!deferTimer) {
        deferTimer = window.setInterval(function () {
          if (!isAudioPlaying()) {
            window.clearInterval(deferTimer);
            deferTimer = null;
            triggerReload();
          }
        }, 3000);
      }
      return;
    }
    if (!canReloadNow()) return;
    reloading = true;
    window.location.reload();
  }

  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!hadController) {
      hadController = true;
      return;
    }
    triggerReload();
  });

  function register() {
    navigator.serviceWorker.register(swUrl, { scope: scope, updateViaCache: "none" })
      .then(function (reg) {
        lastCheck = Date.now();

        function checkForUpdate() {
          var now = Date.now();
          if (now - lastCheck < UPDATE_MIN_INTERVAL_MS) return;
          lastCheck = now;
          reg.update().catch(function () {});
        }

        if (reg.waiting && hadController) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }

        reg.addEventListener("updatefound", function () {
          var installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", function () {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              installing.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });

        document.addEventListener("visibilitychange", function () {
          if (document.visibilityState === "visible") {
            if (pendingReload && !isAudioPlaying()) {
              triggerReload();
              return;
            }
            checkForUpdate();
          }
        });

        window.addEventListener("online", checkForUpdate);
        window.setInterval(checkForUpdate, PERIODIC_CHECK_MS);
      })
      .catch(function () {});
  }

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register);
})();
