/* ============================================================
   AUTOMATION HB — WhatsApp workspace page
   Connection banner + recent automations.
   ============================================================ */
(function () {
  "use strict";

  var STATUS_META = {
    running:   { label: "Running",   cls: "badge--running" },
    paused:    { label: "Paused",    cls: "badge--paused" },
    completed: { label: "Completed", cls: "badge--success" },
    stopped:   { label: "Stopped",   cls: "badge--stopped" }
  };

  var pollTimer = null;

  function renderConnBanner() {
    var el = document.getElementById("connBanner");
    if (!el) return;

    Store.api.getWhatsAppStatus().then(function (res) {
      if (pollTimer) {
          clearTimeout(pollTimer);
          pollTimer = null;
      }
      
      var connected = res.connected;
      if (connected) {
        el.innerHTML =
          '<div class="conn-banner conn-banner--connected" role="status">' +
            '<span class="conn-banner__icon" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>' +
            '<div class="conn-banner__body">' +
              '<div class="conn-banner__title"><span class="dot dot--success" aria-hidden="true"></span>WhatsApp Connected</div>' +
              '<div class="conn-banner__sub">Connected and ready to automate.</div>' +
            "</div>" +
          "</div>";
      } else {
        var statusText = res.status || "Initializing WhatsApp Client...";
        var actionHtml = '';
        if (res.qr) {
            el.innerHTML = 
              '<div class="conn-banner conn-banner--offline" role="status" style="flex-direction: column; align-items: center; text-align: center; gap: 1rem; padding: 2rem;">' +
                '<div class="conn-banner__title" style="font-size: var(--fs-h3);"><span class="dot dot--warning" aria-hidden="true"></span>Scan QR Code to Connect</div>' +
                '<div class="conn-banner__sub">Open WhatsApp on your phone, go to Linked Devices, and scan this code.</div>' +
                '<canvas id="qrCanvas" style="border-radius: var(--radius-md); overflow: hidden; background: white; padding: 0.5rem;"></canvas>' +
              "</div>";
            
            var canvas = document.getElementById("qrCanvas");
            if (canvas && window.QRCode) {
                QRCode.toCanvas(canvas, res.qr, { width: 256, margin: 1, color: { dark: '#000000', light: '#ffffff' } }, function (error) {
                    if (error) console.error("QR Code Error:", error);
                });
            }
            pollTimer = setTimeout(renderConnBanner, 3000);
        } else {
            var statusText = res.status || "Initializing WhatsApp Client...";
            el.innerHTML =
              '<div class="conn-banner conn-banner--offline" role="status">' +
                '<span class="conn-banner__icon" aria-hidden="true"><svg class="icon"><use href="#i-plug"/></svg></span>' +
                '<div class="conn-banner__body">' +
                  '<div class="conn-banner__title"><span class="dot dot--error" aria-hidden="true"></span>WhatsApp is not connected</div>' +
                  '<div class="conn-banner__sub">' + UI.escapeHtml(statusText) + '</div>' +
                "</div>" +
                '<div class="conn-banner__actions">' +
                  '<button type="button" class="btn btn--primary" disabled>Please wait...</button>' +
                "</div>" +
              "</div>";
            
            pollTimer = setTimeout(renderConnBanner, 2000);
        }
      }
    }).catch(function(err) {
      console.error("Failed to fetch WhatsApp status", err);
      pollTimer = setTimeout(renderConnBanner, 5000);
    });
  }

  function renderRecent() {
    var el = document.getElementById("recentList");
    if (!el) return;

    // Simulated fetch latency for skeleton visibility (remove with real API)
    setTimeout(function () {
      Store.api.listAutomations().then(function (list) {
        var recent = list.slice(0, 4);
        if (!recent.length) {
          el.innerHTML =
            '<div class="card card--pad state">' +
              '<span class="state__icon" aria-hidden="true"><svg class="icon"><use href="#i-chat"/></svg></span>' +
              '<div class="state__title">No automations yet</div>' +
              '<p class="state__desc">Create your first automation to get started. It takes less than a minute.</p>' +
              '<a class="btn btn--primary" href="create.html">' +
                '<svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>New Automation' +
              "</a>" +
            "</div>";
          return;
        }

        el.innerHTML =
          '<div class="autolist">' +
            recent.map(function (a) {
              var meta = STATUS_META[a.status] || STATUS_META.completed;
              var inner =
                  '<span class="avatar" aria-hidden="true">' + UI.escapeHtml(UI.initial(a.name)) + "</span>" +
                  '<div class="autolist__main">' +
                    '<div class="autolist__name">' + UI.escapeHtml(a.name) +
                      '<span class="badge ' + meta.cls + '">' + meta.label + "</span>" +
                    "</div>" +
                    '<div class="autolist__meta">' +
                      UI.escapeHtml(a.type) +
                      '<span class="sep" aria-hidden="true"></span>' +
                      UI.escapeHtml(Store.formatDate(a.createdAt)) +
                    "</div>" +
                  "</div>" +
                  '<div class="autolist__counts">' +
                    '<span class="stat stat--row"><span class="stat__value stat__value--success">' + a.sent + '</span><span class="stat__label">sent</span></span>' +
                    '<span class="stat stat--row"><span class="stat__value stat__value--error">' + a.failed + '</span><span class="stat__label">failed</span></span>' +
                    '<span class="stat stat--row"><span class="stat__value stat__value--muted">' + a.skipped + '</span><span class="stat__label">skipped</span></span>' +
                  "</div>";

              var live = a.status === "running" || a.status === "paused";
              var href = live ? ' href="running.html?id=' + encodeURIComponent(a.id) + '"' : "";
              return (
                '<' + (live ? "a" : "div") + ' class="autolist__item' + (live ? " autolist__item--link" : "") + '"' + href + ">" +
                  inner +
                "</" + (live ? "a" : "div") + ">"
              );
            }).join("") +
          "</div>";
      });
    }, 450);
  }

  function init() {
    renderConnBanner();
    renderRecent();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
