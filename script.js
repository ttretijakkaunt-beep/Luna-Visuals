/* Luna Visuals — site behaviour */
(function () {
  "use strict";

  var REPO = "ttretijakkaunt-beep/Luna-Visuals";
  var RELEASES_URL = "https://github.com/" + REPO + "/releases";
  var API_LATEST = "https://api.github.com/repos/" + REPO + "/releases/latest";

  /* ---- Footer year ---- */
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---- Mobile navigation ---- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Открыть меню");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Открыть меню");
        toggle.focus();
      }
    });
  }

  /* ---- Smooth anchor scroll (respect reduced motion) ---- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function (e) {
        var id = link.getAttribute("href");
        if (id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        if (target.hasAttribute("tabindex")) {
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  /* ---- GitHub Releases: show real version / download when published ---- */
  var heroStatus = document.getElementById("hero-version");
  var heroPill = heroStatus ? heroStatus.querySelector(".status-pill") : null;
  var heroText = heroStatus ? heroStatus.querySelector(".hero-version-text") : null;
  var dlStatus = document.getElementById("download-status");
  var dlText = document.getElementById("download-text");
  var dlBtn = document.getElementById("download-btn");
  var dlMeta = document.getElementById("download-meta");

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return "—";
    var units = ["Б", "КБ", "МБ", "ГБ"];
    var i = 0;
    var n = bytes;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i += 1;
    }
    return n.toFixed(i === 0 ? 0 : 1) + " " + units[i];
  }

  function formatDate(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    } catch (err) {
      return iso;
    }
  }

  function pickInstaller(release) {
    var assets = (release && release.assets) || [];
    var exe = null;
    var i;
    for (i = 0; i < assets.length; i += 1) {
      var name = (assets[i].name || "").toLowerCase();
      if (name.endsWith(".exe") && (name.indexOf("setup") !== -1 || name.indexOf("install") !== -1)) {
        exe = assets[i];
        break;
      }
    }
    if (!exe) {
      for (i = 0; i < assets.length; i += 1) {
        if ((assets[i].name || "").toLowerCase().endsWith(".exe")) {
          exe = assets[i];
          break;
        }
      }
    }
    return exe;
  }

  function applyRelease(release) {
    var tag = release.tag_name || release.name || "—";
    var published = release.published_at || release.created_at;
    var asset = pickInstaller(release);
    var releaseUrl = release.html_url || RELEASES_URL;

    if (heroPill) {
      heroPill.textContent = "Версия " + tag;
      heroPill.className = "status-pill status-pill--ready";
    }
    if (heroText) {
      heroText.textContent = "Актуальный релиз опубликован на GitHub.";
    }
    if (dlStatus) {
      dlStatus.innerHTML = '<span class="status-pill status-pill--ready">Релиз опубликован</span>';
    }
    if (dlText) {
      dlText.textContent =
        "Актуальная версия лаунчера доступна для скачивания. Нажмите кнопку ниже, чтобы загрузить Windows-установщик с GitHub Releases.";
    }
    if (dlBtn) {
      if (asset && asset.browser_download_url) {
        dlBtn.textContent = "Скачать установщик (" + tag + ")";
        dlBtn.setAttribute("href", asset.browser_download_url);
        dlBtn.removeAttribute("target");
        dlBtn.removeAttribute("rel");
      } else {
        dlBtn.textContent = "Открыть страницу релиза";
        dlBtn.setAttribute("href", releaseUrl);
        dlBtn.setAttribute("target", "_blank");
        dlBtn.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (dlMeta) {
      dlMeta.hidden = false;
      var set = function (id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = value;
      };
      set("meta-version", tag);
      set("meta-date", formatDate(published));
      set("meta-file", asset ? asset.name : "См. страницу релиза");
      set("meta-size", asset ? formatBytes(asset.size) : "—");
    }
  }

  function keepPendingState() {
    /* No confirmed release: keep the honest "not published" state. */
    if (dlBtn) {
      dlBtn.textContent = "Открыть страницу релизов";
      dlBtn.setAttribute("href", RELEASES_URL);
      dlBtn.setAttribute("target", "_blank");
      dlBtn.setAttribute("rel", "noopener noreferrer");
    }
  }

  if (window.fetch) {
    fetch(API_LATEST, {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then(function (res) {
        if (!res.ok) throw new Error("no release");
        return res.json();
      })
      .then(function (data) {
        if (data && (data.tag_name || data.assets)) {
          applyRelease(data);
        } else {
          keepPendingState();
        }
      })
      .catch(function () {
        keepPendingState();
      });
  }
})();
