/* ============================================================
   AUTOMATION HB — Shared UI helpers
   Toast, modal/bottom-sheet dialog, focus management.
   ============================================================ */
(function (global) {
  "use strict";

  var UI = {};

  /* ---------------- Toasts ---------------- */
  function ensureToastWrap() {
    var w = document.querySelector(".toast-wrap");
    if (!w) {
      w = document.createElement("div");
      w.className = "toast-wrap";
      w.setAttribute("aria-live", "polite");
      document.body.appendChild(w);
    }
    return w;
  }

  UI.toast = function (message, type) {
    type = type || "success";
    var wrap = ensureToastWrap();
    var el = document.createElement("div");
    el.className = "toast toast--" + type;
    el.setAttribute("role", "status");
    var icon = type === "error" ? "i-alert" : type === "info" ? "i-info" : "i-check-circle";
    el.innerHTML =
      '<svg class="icon" aria-hidden="true"><use href="#' + icon + '"/></svg>' +
      '<span>' + escapeHtml(message) + "</span>";
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = "opacity .25s ease, transform .25s ease";
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      setTimeout(function () { el.remove(); }, 260);
    }, 3200);
  };

  /* ---------------- Dialog (modal / bottom sheet) ---------------- */
  var activeDialog = null;
  var lastFocused = null;

  /**
   * UI.dialog({ title, body (html string), actions: [{label, kind, value, primary}], dismissLabel })
   * Resolves with the clicked action's `value` (or null on cancel/backdrop/ESC).
   * On mobile the panel renders as a bottom sheet via CSS.
   */
  UI.dialog = function (opts) {
    return new Promise(function (resolve) {
      closeExisting();
      lastFocused = document.activeElement;

      var overlay = document.createElement("div");
      overlay.className = "overlay";
      overlay.setAttribute("role", "presentation");

      var panel = document.createElement("div");
      panel.className = "dialog";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-labelledby", "wts-dialog-title");

      var head = "";
      if (opts.title) {
        head =
          '<div class="dialog__head">' +
            '<h2 class="dialog__title" id="wts-dialog-title">' + escapeHtml(opts.title) + "</h2>" +
            '<button type="button" class="btn-icon dialog__close" aria-label="Close dialog">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>' +
            "</button>" +
          "</div>";
      }

      var actions = (opts.actions || []).map(function (a) {
        return (
          '<button type="button" class="btn ' + (a.kind === "danger" ? "btn--danger" : a.kind === "danger-outline" ? "btn--danger-outline" : a.kind === "ghost" ? "btn--ghost" : a.kind === "primary" ? "btn--primary" : "btn--secondary") + '" data-value="' + escapeHtml(String(a.value || "")) + '">' +
            escapeHtml(a.label) +
          "</button>"
        );
      }).join("");

      panel.innerHTML =
        head +
        '<div class="dialog__body">' + (opts.body || "") + "</div>" +
        (actions ? '<div class="dialog__actions">' + actions + "</div>" : "");

      overlay.appendChild(panel);
      document.body.appendChild(overlay);

      function close(result) {
        if (!overlay.isConnected) return;
        overlay.classList.remove("overlay--open");
        activeDialog = null;
        setTimeout(function () {
          overlay.remove();
          if (lastFocused && lastFocused.focus) lastFocused.focus();
        }, 200);
        resolve(result);
      }

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          overlay.classList.add("overlay--open");
          var first = panel.querySelector('[data-value]');
          if (first) first.focus();
        });
      });

      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) close(null);
      });

      panel.querySelector(".dialog__close").addEventListener("click", function () { close(null); });
      panel.querySelectorAll("[data-value]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          close(btn.getAttribute("data-value"));
        });
      });

      function onKey(e) {
        if (e.key === "Escape") { close(null); }
        if (e.key === "Tab") {
          var focusables = panel.querySelectorAll('button, [href], input, textarea, [tabindex]:not([tabindex="-1"])');
          if (!focusables.length) return;
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
      document.addEventListener("keydown", onKey, true);
      setTimeout(function () {
        document.removeEventListener("keydown", onKey, true);
      }, 400);
      activeDialog = { overlay: overlay, close: close };
    });
  };

  function closeExisting() {
    if (activeDialog) {
      activeDialog.close(null);
      activeDialog = null;
    }
  }

  /* ---------------- Escape html ---------------- */
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  UI.escapeHtml = escapeHtml;

  /* ---------------- Button loading state ---------------- */
  UI.setLoading = function (btn, loading) {
    if (loading) {
      btn.classList.add("btn--loading");
      btn.setAttribute("aria-busy", "true");
      btn.disabled = true;
    } else {
      btn.classList.remove("btn--loading");
      btn.removeAttribute("aria-busy");
      btn.disabled = false;
    }
  };

  /* ---------------- Micro helpers ---------------- */
  UI.initial = function (name) {
    var n = String(name || "?").trim();
    var parts = n.split(/\s+/);
    return (parts[0][0] || "?") + (parts.length > 1 ? parts[1][0] : "");
  }.bind(null);

  UI.mount = function (id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };

  UI.qs = function (sel, root) {
    return (root || document).querySelector(sel);
  };

  UI.qsa = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  global.UI = UI;
})(window);
