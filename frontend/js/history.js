/* ============================================================
   AUTOMATION HB — Previous automations (list + detail view)
   Desktop: denser list rows; detail log as table.
   Mobile : stacked cards; detail log as stacked cards.
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("historyRoot");

  var STATUS_META = {
    running:   { label: "Running",   cls: "badge--running" },
    paused:    { label: "Paused",    cls: "badge--paused" },
    completed: { label: "Completed", cls: "badge--success" },
    stopped:   { label: "Stopped",   cls: "badge--stopped" }
  };

  function statusBadge(a) {
    var meta = STATUS_META[a.status] || STATUS_META.completed;
    return '<span class="badge ' + meta.cls + '">' + meta.label + "</span>";
  }

  function countsRow(a) {
    return (
      '<div class="autolist__counts">' +
        '<span class="stat stat--row"><span class="stat__value stat__value--success">' + a.sent + '</span><span class="stat__label">sent</span></span>' +
        '<span class="stat stat--row"><span class="stat__value stat__value--error">' + a.failed + '</span><span class="stat__label">failed</span></span>' +
        '<span class="stat stat--row"><span class="stat__value stat__value--muted">' + a.skipped + '</span><span class="stat__label">skipped</span></span>' +
      "</div>"
    );
  }

  /* ---------------- List ---------------- */

  function renderList(list) {
    if (!list.length) {
      root.innerHTML =
        '<header class="page-head">' +
          "<div><h1 class=\"page-head__title\">Previous Automations</h1>" +
          '<p class="page-head__sub">No automations yet. When you run one, it will show up here.</p></div>' +
          '<div class="page-head__actions"><a class="btn btn--primary" href="create.html"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>New Automation</a></div>' +
        "</header>" +
        '<div class="card card--pad state">' +
          '<span class="state__icon" aria-hidden="true"><svg class="icon"><use href="#i-clock"/></svg></span>' +
          '<div class="state__title">No automations yet</div>' +
          '<p class="state__desc">Create your first automation to get started. It takes less than a minute.</p>' +
        "</div>";
      return;
    }

    root.innerHTML =
      '<header class="page-head">' +
        "<div><h1 class=\"page-head__title\">Previous Automations</h1>" +
        '<p class="page-head__sub">Every automation you have run, with its results.</p></div>' +
        '<div class="page-head__actions"><a class="btn btn--primary" href="create.html"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>New Automation</a></div>' +
      "</header>" +

      '<div class="autolist">' +
        list.map(function (a) {
          var live = a.status === "running" || a.status === "paused";
          var target = live ? "running.html?id=" + encodeURIComponent(a.id) : "history.html?automation=" + encodeURIComponent(a.id);
          var inner =
            '<span class="avatar" aria-hidden="true">' + UI.escapeHtml(UI.initial(a.name)) + "</span>" +
            '<div class="autolist__main">' +
              '<div class="autolist__name">' + UI.escapeHtml(a.name) + statusBadge(a) + "</div>" +
              '<div class="autolist__meta">' +
                UI.escapeHtml(a.type) +
                '<span class="sep" aria-hidden="true"></span>' +
                UI.escapeHtml(Store.formatDate(a.createdAt)) +
                '<span class="sep" aria-hidden="true"></span>' +
                (live ? "Running now" : "View details") +
              "</div>" +
            "</div>" +
            countsRow(a) +
            '<svg class="icon" aria-hidden="true" style="flex-shrink:0; color: var(--text-400);"><use href="#i-chevron-right"/></svg>';

          return (
            '<a class="autolist__item autolist__item--link" href="' + target + '">' +
              inner +
            "</a>"
          );
        }).join("") +
      "</div>";
  }

  /* ---------------- Detail ---------------- */

  function renderDetail(a) {
    // Demo pagination: show a slice like a backend page would return
    var LOG_PAGE = 50;
    var log = a.contacts.slice(0, LOG_PAGE);
    var logNote = a.contacts.length > LOG_PAGE
      ? '<p class="text-muted mt-3" style="font-size: var(--fs-sm);">Showing first ' + LOG_PAGE + " of " + a.contacts.length + " contacts.</p>"
      : "";

    var previewBody = String(a.message || "")
      .split("\n")
      .map(function (line) { return "<p>" + UI.escapeHtml(line) + "</p>"; })
      .join("");

    var stats =
      '<div class="counts">' +
        '<div class="counts__item"><div class="counts__value counts__value--success">' + a.sent + '</div><div class="counts__label">Sent</div></div>' +
        '<div class="counts__item"><div class="counts__value counts__value--error">' + a.failed + '</div><div class="counts__label">Failed</div></div>' +
        '<div class="counts__item"><div class="counts__value counts__value--muted">' + a.skipped + '</div><div class="counts__label">Skipped</div></div>' +
      "</div>";

    root.innerHTML =
      '<a class="btn btn--ghost btn--sm" href="history.html">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-arrow-left"/></svg>All Automations' +
      "</a>" +

      '<div class="mt-4" style="display:flex; align-items:flex-start; justify-content:space-between; gap: var(--space-4); flex-wrap: wrap;">' +
        '<div>' +
          '<h1 class="page-head__title">' + UI.escapeHtml(a.name) + "</h1>" +
          '<p class="page-head__sub" style="margin-top: var(--space-2);">' + UI.escapeHtml(a.type) + " · " + UI.escapeHtml(Store.formatDate(a.createdAt)) + "</p>" +
        "</div>" +
        statusBadge(a) +
      "</div>" +

      '<div class="card card--pad mt-5" style="display:flex; flex-direction:column; gap: var(--space-4);">' +
        '<div>' +
          '<div class="section-title" style="margin-bottom: var(--space-3); font-size: var(--fs-h3);">Results</div>' +
          stats +
        "</div>" +
        "<hr style=\"border:none; border-top:1px solid var(--border);\">" +
        '<div>' +
          '<div class="section-title" style="margin-bottom: var(--space-3); font-size: var(--fs-h3);">Message</div>' +
          '<div class="bubble">' + previewBody + "</div>" +
        "</div>" +
      "</div>" +

      '<div class="mt-5">' +
        '<h2 class="section-title">Contact Log' +
          '<span class="text-muted" style="font-size: var(--fs-sm); font-weight:600;">' + a.contacts.length + " contacts</span>" +
        "</h2>" +

        '<div class="card" style="overflow:hidden;">' +
          '<div class="table-wrap" style="overflow-x:auto;">' +
            "<table class=\"table\">" +
              "<thead><tr><th>Contact</th><th>Number</th><th>Status</th></tr></thead>" +
              "<tbody>" +
                log.map(function (c) {
                  return (
                    "<tr>" +
                      '<td><div class="table__name"><span class="avatar avatar--sm" aria-hidden="true">' + UI.escapeHtml(UI.initial(c.name)) + "</span>" + UI.escapeHtml(c.name) + "</div></td>" +
                      '<td class="table__num">' + UI.escapeHtml(c.number) + "</td>" +
                      "<td>" + contactStatus(c.status) + "</td>" +
                    "</tr>"
                  );
                }).join("") +
              "</tbody>" +
            "</table>" +
          "</div>" +
          '<div class="logcards">' +
            log.map(function (c) {
              return (
                '<div class="logcards__item">' +
                  '<span class="avatar avatar--sm" aria-hidden="true">' + UI.escapeHtml(UI.initial(c.name)) + "</span>" +
                  '<div class="logcards__meta">' +
                    '<div class="logcards__name">' + UI.escapeHtml(c.name) + "</div>" +
                    '<div class="logcards__num">' + UI.escapeHtml(c.number) + "</div>" +
                  "</div>" +
                  contactStatus(c.status) +
                "</div>"
              );
            }).join("") +
          "</div>" +
          logNote +
        "</div>" +
      "</div>" +

      '<div class="mt-6" style="display:flex; gap: var(--space-3); flex-wrap: wrap;">' +
        '<a class="btn btn--primary" href="create.html"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Create New Automation</a>' +
        '<a class="btn btn--secondary" href="history.html">Back to All Automations</a>' +
      "</div>";
  }

  function contactStatus(status) {
    var map = {
      sent: '<span class="badge badge--success"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>Sent</span>',
      failed: '<span class="badge badge--error">Failed</span>',
      skipped: '<span class="badge badge--stopped">Skipped</span>',
      pending: '<span class="badge badge--coming">Pending</span>'
    };
    return map[status] || map.pending;
  }

  /* ---------------- Init ---------------- */

  function init() {
    var params = new URLSearchParams(window.location.search);
    var detailId = params.get("automation");

    var clearBtn = document.getElementById("clearHistoryBtn");
    if (clearBtn) {
      if (detailId) {
        clearBtn.style.display = "none"; // Hide clear button on detail view
      } else {
        clearBtn.addEventListener("click", function () {
          UI.dialog({
            title: "Clear Automation History?",
            body: "<p>Are you sure you want to delete all automation history? This cannot be undone.</p>",
            actions: [
              { label: "Cancel", value: "cancel", kind: "secondary" },
              { label: "Clear", value: "clear", kind: "danger" }
            ]
          }).then(function (choice) {
            if (choice === "clear") {
              UI.setLoading(clearBtn, true);
              Store.api.clearAutomations().then(function () {
                Store.api.listAutomations().then(renderList);
                UI.setLoading(clearBtn, false);
                UI.toast("History cleared.", "success");
              });
            }
          });
        });
      }
    }

    setTimeout(function () {
      if (detailId) {
        Store.api.getAutomation(detailId).then(function (a) {
          if (!a) { root.innerHTML = '<div class="state card card--pad mt-6"><div class="state__title">Automation not found</div><a class="btn btn--primary mt-3" href="history.html">Back to Automations</a></div>'; return; }
          renderDetail(a);
        });
      } else {
        Store.api.listAutomations().then(renderList);
      }
    }, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
