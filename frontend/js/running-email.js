(function () {
  "use strict";

  var viewEl = document.getElementById("runningView");
  var backBtn = document.getElementById("btnBack");
  
  var urlParams = new URLSearchParams(window.location.search);
  var jobId = urlParams.get("id");

  var state = {
    subject: "Loading...",
    total: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    status: "loading", // loading, running, paused, stopped, completed
    currentEmail: "-",
    currentName: "-",
    interval: null
  };

  function init() {
    if (!jobId) {
      window.location.href = "email.html";
      return;
    }

    pollStatus();
    state.interval = setInterval(pollStatus, 2000);

    backBtn.addEventListener("click", function() {
      if (state.status === "running") {
        UI.dialog({
          title: "Leave page?",
          body: "The automation will continue running in the background.",
          actions: [
            { label: "Cancel", value: "cancel", kind: "secondary" },
            { label: "Leave", value: "leave", kind: "primary" }
          ]
        }).then(function (val) {
          if (val === "leave") window.location.href = "email.html";
        });
      } else {
        window.location.href = "email.html";
      }
    });
  }

  function pollStatus() {
    Store.api.getEmailAutomation(jobId).then(function(res) {
      state.subject = res.subject || "Email Automation";
      state.total = res.total || 0;
      state.sent = res.sent || 0;
      state.failed = res.failed || 0;
      state.skipped = res.skipped || 0;
      state.status = res.status || "running";
      
      var processed = state.sent + state.failed + state.skipped;
      if (state.status === "completed" || state.status === "stopped") {
        if (state.interval) clearInterval(state.interval);
      } else {
        state.currentName = "Recipient " + (processed + 1);
        state.currentEmail = "Processing...";
      }

      render();
    }).catch(function(err) {
      console.error(err);
      if (state.interval) clearInterval(state.interval);
    });
  }

  function stopSimulation() {
    UI.dialog({
      title: "Stop this automation?",
      body: "The remaining emails will not be sent.",
      actions: [
        { label: "Keep Running", value: "cancel", kind: "secondary" },
        { label: "Stop Automation", value: "stop", kind: "primary" }
      ]
    }).then(function (val) {
      if (val === "stop") {
        var btn = document.getElementById("btnStop");
        if (btn) btn.disabled = true;
        
        Store.api.stopEmailAutomation(jobId).then(function() {
          state.status = "stopped";
          if (state.interval) clearInterval(state.interval);
          render();
        });
      }
    });
  }

  function render() {
    if (state.status === "loading") {
      viewEl.innerHTML = '<div style="text-align: center; padding: var(--space-6); color: var(--text-500);">Loading...</div>';
      return;
    }

    var processed = state.sent + state.failed + state.skipped;
    var pct = state.total > 0 ? (processed / state.total * 100) : 0;
    
    var html = '<div style="max-width: 600px; margin: 0 auto;">';

    if (state.status === "completed" || state.status === "stopped") {
      var isStopped = state.status === "stopped";
      var icon = isStopped ? "i-alert" : "i-check";
      var color = isStopped ? "var(--status-warn-bg)" : "var(--status-success-bg)";
      var textColor = isStopped ? "var(--status-warn-text)" : "var(--status-success-text)";
      var title = isStopped ? "Email Automation Stopped" : "Email Automation Complete";

      html += 
        '<div style="text-align: center; margin-bottom: var(--space-6);">' +
          '<div style="width: 64px; height: 64px; border-radius: 50%; background: ' + color + '; color: ' + textColor + '; display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-4);">' +
            '<svg class="icon" style="width: 32px; height: 32px;"><use href="#' + icon + '"/></svg>' +
          '</div>' +
          '<h1 class="page-head__title" style="font-size: var(--fs-h2);">' + title + '</h1>' +
          '<div style="font-weight: 600; font-size: var(--fs-lg); margin-top: var(--space-2);">' + UI.escapeHtml(state.subject) + '</div>' +
        '</div>' +

        '<div class="card card--pad" style="text-align: center; margin-bottom: var(--space-5);">' +
          '<div style="font-weight: 700; font-size: var(--fs-xl); margin-bottom: var(--space-1);">' + processed + ' / ' + state.total + '</div>' +
          '<div class="text-muted" style="margin-bottom: var(--space-4);">Recipients Processed</div>' +
          
          '<div style="display: flex; justify-content: center; gap: var(--space-5);">' +
            '<div>' +
              '<div style="font-weight: 600; color: var(--status-success-text); font-size: var(--fs-lg);">' + state.sent + '</div>' +
              '<div style="font-size: var(--fs-sm); color: var(--text-500);">Sent</div>' +
            '</div>' +
            '<div>' +
              '<div style="font-weight: 600; color: var(--status-error-text); font-size: var(--fs-lg);">' + state.failed + '</div>' +
              '<div style="font-size: var(--fs-sm); color: var(--text-500);">Failed</div>' +
            '</div>' +
            '<div>' +
              '<div style="font-weight: 600; color: var(--text-400); font-size: var(--fs-lg);">' + state.skipped + '</div>' +
              '<div style="font-size: var(--fs-sm); color: var(--text-500);">Skipped</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div style="display: flex; gap: var(--space-3); justify-content: center;">' +
          '<a href="email.html" class="btn btn--secondary">Back to Dashboard</a>' +
          '<a href="create-email.html" class="btn btn--primary">Create New Automation</a>' +
        '</div>';

    } else {
      // Running
      var badgeHtml = '<span class="badge badge--success"><span class="dot dot--success" aria-hidden="true" style="animation: pulse 2s infinite;"></span>Running</span>';
      
      var remaining = state.total - processed;

      html +=
        '<div class="card card--pad">' +
          '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">' +
            '<div style="font-weight: 600; font-size: var(--fs-lg);">' + UI.escapeHtml(state.subject) + '</div>' +
            '<div>' + badgeHtml + '</div>' +
          '</div>' +

          '<div style="display: flex; justify-content: space-between; font-size: var(--fs-sm); margin-bottom: var(--space-2);">' +
            '<span style="font-weight: 600;">' + processed + ' / ' + state.total + ' completed</span>' +
            '<span class="text-muted">' + Math.round(pct) + '%</span>' +
          '</div>' +
          
          '<div class="progress" style="margin-bottom: var(--space-4);">' +
            '<div class="progress__fill" style="width: ' + pct + '%; background-color: var(--brand-500);"></div>' +
          '</div>' +

          '<div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-3); padding: var(--space-3); background: var(--surface-50); border-radius: var(--radius-md); margin-bottom: var(--space-4); text-align: center;">' +
            '<div><div style="font-weight: 600; color: var(--status-success-text);">' + state.sent + ' Sent</div></div>' +
            '<div><div style="font-weight: 600; color: var(--status-error-text);">' + state.failed + ' Failed</div></div>' +
            '<div><div style="font-weight: 600; color: var(--text-500);">' + state.skipped + ' Skipped</div></div>' +
          '</div>' +

          '<div style="text-align: center;">' +
            '<div style="font-size: var(--fs-sm); color: var(--text-500); margin-bottom: var(--space-1);">Currently processing...</div>' +
            '<div style="font-weight: 600; color: var(--text-900);">' + UI.escapeHtml(state.currentName) + '</div>' +
            '<div style="font-size: var(--fs-sm); color: var(--text-500);">' + remaining + ' left</div>' +
          '</div>' +

          '<hr style="border: none; border-top: 1px solid var(--border-color); margin: var(--space-4) 0;">' +
          
          '<div style="display: flex; gap: var(--space-3); justify-content: center;">' +
            '<button type="button" class="btn btn--ghost" id="btnStop" style="color: var(--status-error-text);">Stop</button>' +
          '</div>' +
        '</div>';
    }

    html += '</div>';
    viewEl.innerHTML = html;

    // Bind dynamic buttons
    var btnStop = document.getElementById("btnStop");
    if (btnStop) btnStop.addEventListener("click", stopSimulation);
  }

  init();

})();
