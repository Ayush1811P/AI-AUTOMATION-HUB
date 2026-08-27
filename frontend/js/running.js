/* ============================================================
   AUTOMATION HB — Running automation screen
   Live progress (running / paused / stopped / completed).
   Demo progress simulation; swap tickAutomation for a poll of
   the agent status endpoint in production.
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("runRoot");
  var TICK_MS = 700;
  var timer = null;
  var currentId = null;

  function idFromUrl() {
    var p = new URLSearchParams(window.location.search);
    return { id: p.get("id"), type: p.get("type") };
  }

  function progressPct(a) {
    if (!a.total) return 0;
    var done = a.sent + a.failed + a.skipped;
    return Math.min(100, Math.round((done / a.total) * 100));
  }

  /* ---------------- Renders ---------------- */

  function renderRunning(a) {
    var pct = progressPct(a);
    var done = a.sent + a.failed + a.skipped;
    root.innerHTML =
      '<section aria-label="Automation running">' +
        '<div style="display:flex; align-items:center; justify-content:space-between; gap: var(--space-3); flex-wrap: wrap;">' +
          '<h1 class="page-head__title">' + UI.escapeHtml(a.name) + "</h1>" +
          '<span class="badge badge--running"><span class="dot dot--running dot--pulse" aria-hidden="true"></span>Running</span>' +
        "</div>" +
        '<p class="page-head__sub" style="margin-top: var(--space-2);">' + UI.escapeHtml(a.type) + "</p>" +

        '<div class="card card--pad mt-5" style="display:flex; flex-direction:column; gap: var(--space-4);">' +
          '<div>' +
            '<div class="progress__labels">' +
              '<span><span class="stat__value">' + done + "</span> / " + a.total + "</span>" +
              '<span>' + pct + "%</span>" +
            "</div>" +
            '<div class="progress progress--lg mt-2" role="progressbar" aria-valuemin="0" aria-valuemax="' + a.total + '" aria-valuenow="' + done + '" aria-label="Progress">' +
              '<div class="progress__bar" style="width:' + pct + '%"></div>' +
            "</div>" +
          "</div>" +

          '<div class="counts">' +
            '<div class="counts__item"><div class="counts__value counts__value--success">' + a.sent + '</div><div class="counts__label">Sent</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--error">' + a.failed + '</div><div class="counts__label">Failed</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--muted">' + a.skipped + '</div><div class="counts__label">Skipped</div></div>' +
          "</div>" +

          (a.currentName
            ? '<div class="processing">' +
                '<span class="avatar avatar--sm" aria-hidden="true">' + UI.escapeHtml(UI.initial(a.currentName)) + "</span>" +
                '<div style="min-width:0;">' +
                  '<div class="processing__label">Currently processing</div>' +
                  '<div class="processing__name">' + UI.escapeHtml(a.currentName) + "</div>" +
                "</div>" +
              "</div>"
            : "") +
        "</div>" +

        '<div class="sticky-actions">' +
          '<button type="button" class="btn btn--secondary btn--lg" id="pauseBtn">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-pause"/></svg>Pause' +
          "</button>" +
          '<button type="button" class="btn btn--danger-outline btn--lg" id="stopBtn">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-stop"/></svg>Stop' +
          "</button>" +
        "</div>" +
      "</section>";

    document.getElementById("pauseBtn").addEventListener("click", function () {
      Store.api.pauseAutomation(a.id).then(function (updated) {
        if (updated) { stopTimer(); render(updated); UI.toast("Automation paused.", "info"); }
      });
    });

    document.getElementById("stopBtn").addEventListener("click", function () {
      confirmStop(a);
    });
  }

  function renderPaused(a) {
    var done = a.sent + a.failed + a.skipped;
    var remaining = Math.max(0, a.total - done);
    root.innerHTML =
      '<section aria-label="Automation paused">' +
        '<div style="display:flex; align-items:center; justify-content:space-between; gap: var(--space-3); flex-wrap: wrap;">' +
          '<h1 class="page-head__title">' + UI.escapeHtml(a.name) + "</h1>" +
          '<span class="badge badge--paused"><span class="dot dot--paused" aria-hidden="true"></span>Paused</span>' +
        "</div>" +
        '<p class="page-head__sub" style="margin-top: var(--space-2);">' + done + " of " + a.total + " completed · " + remaining + " remaining</p>" +

        '<div class="card card--pad mt-5" style="display:flex; flex-direction:column; gap: var(--space-4);">' +
          '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + a.total + '" aria-valuenow="' + done + '" aria-label="Progress">' +
            '<div class="progress__bar" style="width:' + progressPct(a) + '%"></div>' +
          "</div>" +
          '<div class="counts">' +
            '<div class="counts__item"><div class="counts__value counts__value--success">' + a.sent + '</div><div class="counts__label">Sent</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--error">' + a.failed + '</div><div class="counts__label">Failed</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--muted">' + a.skipped + '</div><div class="counts__label">Skipped</div></div>' +
          "</div>" +
        "</div>" +

        '<div class="sticky-actions">' +
          '<button type="button" class="btn btn--primary btn--lg" id="resumeBtn">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-play"/></svg>Resume' +
          "</button>" +
          '<button type="button" class="btn btn--danger-outline btn--lg" id="stopBtn">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-stop"/></svg>Stop' +
          "</button>" +
        "</div>" +
      "</section>";

    document.getElementById("resumeBtn").addEventListener("click", function () {
      Store.api.resumeAutomation(a.id).then(function (updated) {
        if (updated) { render(updated); UI.toast("Automation resumed.", "success"); }
      });
    });
    document.getElementById("stopBtn").addEventListener("click", function () {
      confirmStop(a);
    });
  }

  function renderStopped(a) {
    var done = a.sent + a.failed + a.skipped;
    root.innerHTML =
      '<section aria-label="Automation stopped">' +
        '<div style="display:flex; align-items:center; justify-content:space-between; gap: var(--space-3); flex-wrap: wrap;">' +
          '<h1 class="page-head__title">' + UI.escapeHtml(a.name) + "</h1>" +
          '<span class="badge badge--stopped"><span class="dot" aria-hidden="true"></span>Stopped</span>' +
        "</div>" +
        '<div class="card card--pad state mt-5">' +
          '<span class="state__icon" aria-hidden="true"><svg class="icon"><use href="#i-stop"/></svg></span>' +
          '<div class="state__title">Automation stopped</div>' +
          '<p class="state__desc">' + done + " of " + a.total + " contacts were processed before this automation was stopped. You can start a new automation anytime.</p>" +
          '<div class="mt-3" style="display:flex; gap: var(--space-3); flex-wrap: wrap; justify-content:center;">' +
            '<a class="btn btn--primary" href="create.html"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>New Automation</a>' +
            '<a class="btn btn--secondary" href="history.html">View History</a>' +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function renderCompleted(a) {
    root.innerHTML =
      '<section aria-label="Automation complete">' +
        '<div class="card card--pad state">' +
          '<span class="state__icon" style="background: var(--status-success-bg); color: var(--status-success-text);" aria-hidden="true">' +
            '<svg class="icon"><use href="#i-check-circle"/></svg>' +
          "</span>" +
          '<span class="badge badge--success">Completed</span>' +
          '<div class="state__title" style="font-size: var(--fs-h1);">Automation Complete</div>' +
          '<p class="state__desc">' + UI.escapeHtml(a.name) + " · " + a.total + " contacts processed</p>" +
          '<div class="counts mt-2" style="width:100%; max-width: 26rem;">' +
            '<div class="counts__item"><div class="counts__value counts__value--success">' + a.sent + '</div><div class="counts__label">Sent</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--error">' + a.failed + '</div><div class="counts__label">Failed</div></div>' +
            '<div class="counts__item"><div class="counts__value counts__value--muted">' + a.skipped + '</div><div class="counts__label">Skipped</div></div>' +
          "</div>" +
          '<div class="mt-3" style="display:flex; gap: var(--space-3); flex-wrap: wrap; justify-content:center;">' +
            '<a class="btn btn--secondary" href="history.html?automation=' + encodeURIComponent(a.id) + '">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>View Details' +
            "</a>" +
            '<a class="btn btn--primary" href="create.html">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Create New Automation' +
            "</a>" +
          "</div>" +
        "</div>" +
      "</section>";
  }

  function renderNotFound() {
    root.innerHTML =
      '<div class="card card--pad state">' +
        '<span class="state__icon" aria-hidden="true"><svg class="icon"><use href="#i-info"/></svg></span>' +
        '<div class="state__title">No automation running</div>' +
        '<p class="state__desc">There is no automation with that ID. Create a new one to get started.</p>' +
        '<a class="btn btn--primary" href="create.html"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>New Automation</a>' +
      "</div>";
  }

  /* ---------------- Actions ---------------- */

  function confirmStop(a) {
    var done = a.sent + a.failed + a.skipped;
    UI.dialog({
      title: "Stop Automation?",
      body:
        "<p>" + done + " of " + a.total + " contacts have been processed so far.</p>" +
        '<p class="mt-2">Stopping will <span class="dialog__emph">cancel the remaining ' + Math.max(0, a.total - done) + "</span> messages.</p>",
      actions: [
        { label: "Cancel", value: "cancel", kind: "secondary" },
        { label: "Yes, Stop", value: "stop", kind: "danger" }
      ]
    }).then(function (choice) {
      if (choice !== "stop") return;
      stopTimer();
      if (currentId.type === "email") {
        Store.api.stopEmailAutomation(a.id).then(function (updated) {
          if (updated) { render(updated); UI.toast("Automation stopped.", "info"); }
        });
      } else {
        Store.api.stopAutomation(a.id).then(function (updated) {
          if (updated) { render(updated); UI.toast("Automation stopped.", "info"); }
        });
      }
    });
  }

  /* ---------------- Simulator ---------------- */

  function startTimer() {
    if (timer) return;
    timer = setInterval(function () {
      var promise = (currentId.type === "email") 
        ? Store.api.getEmailAutomationLogs(currentId.id) 
        : Store.api.tickAutomation(currentId.id);
        
      promise.then(function (a) {
        if (!a) return;
        if (a.status === "completed") {
          stopTimer();
          render(a);
          UI.toast("Automation completed successfully.", "success");
        } else {
          render(a);
        }
      });
    }, TICK_MS);
  }

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  /* ---------------- Main render ---------------- */

  function render(a) {
    switch (a.status) {
      case "running":
        renderRunning(a);
        if (a.total - (a.sent + a.failed + a.skipped) > 0) startTimer();
        else { stopTimer(); }
        break;
      case "paused":
        stopTimer();
        renderPaused(a);
        break;
      case "stopped":
        stopTimer();
        renderStopped(a);
        break;
      case "completed":
        stopTimer();
        renderCompleted(a);
        break;
      default:
        renderNotFound();
    }
  }

  function init() {
    currentId = idFromUrl();
    if (!currentId.id) { renderNotFound(); return; }
    
    var promise = (currentId.type === "email")
      ? Store.api.getEmailAutomationLogs(currentId.id)
      : Store.api.getAutomation(currentId.id);
      
    promise.then(function (a) {
      if (!a) { renderNotFound(); return; }
      render(a);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
