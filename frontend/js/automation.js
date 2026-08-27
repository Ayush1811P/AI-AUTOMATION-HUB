/* ============================================================
   AUTOMATION HB — Create Automation wizard (2 steps)
   Step 1: Contacts (upload + validate)
   Step 2: Message & Start (editor + templates + preview + summary)
   ============================================================ */
(function () {
  "use strict";

  var MAX_FILE_MB = 5;
  var flow = {
    step: 1,
    fileName: null,
    ready: [],      // [{ name, number }]
    problems: [],   // [{ row, reason }]
    previewName: "Rahul Sharma",
    message: "",
    automationName: "Feedback Request"
  };

  var wizardEl = document.getElementById("wizard");
  var backBtn = document.getElementById("wizardBack");
  var backLabel = document.getElementById("wizardBackLabel");
  var stepBar = document.getElementById("stepBar");

  var DEFAULT_TPL = "tpl-friendly";

  /* ============================================================
     Stepper helpers
     ============================================================ */
  function setStep(n) {
    flow.step = n;
    document.querySelectorAll(".stepper__step").forEach(function (el) {
      var num = parseInt(el.getAttribute("data-step"), 10);
      if (num === n) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    stepBar.classList.toggle("stepper__bar--full", n === 2);

    if (n === 1) {
      backBtn.setAttribute("aria-label", "Back to WhatsApp Automation");
      backLabel.textContent = "WhatsApp Automation";
    } else {
      backBtn.setAttribute("aria-label", "Back to contacts step");
      backLabel.textContent = "Step 1 · Contacts";
    }
  }

  backBtn.addEventListener("click", function () {
    if (flow.step === 2) {
      setStep(1);
      renderStep1();
    } else {
      window.location.href = "whatsapp.html";
    }
  });

  /* ============================================================
     Step 1 — Contacts
     ============================================================ */
  function renderStep1() {
    wizardEl.innerHTML =
      '<section aria-label="Step 1 of 2: Add your contacts">' +
        '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Add your contacts</h1>' +
        '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
          "Upload a CSV or Excel file with your customer contacts. We'll check it for you right away." +
        "</p>" +

        '<div class="card card--pad">' +
          '<div class="upload" id="uploadZone">' +
            '<span class="upload__icon" aria-hidden="true"><svg class="icon"><use href="#i-upload"/></svg></span>' +
            '<div class="upload__title">Drag &amp; drop your CSV or Excel file here</div>' +
            '<div class="upload__or">or</div>' +
            '<label class="btn btn--primary" for="fileInput">' +
              "Choose File" +
            "</label>" +
            '<div class="upload__formats" aria-label="Accepted formats">' +
              '<span class="badge badge--stopped">CSV</span>' +
              '<span class="badge badge--stopped">XLS</span>' +
              '<span class="badge badge--stopped">XLSX</span>' +
            "</div>" +
            '<input type="file" id="fileInput" accept=".csv,.xls,.xlsx" class="visually-hidden">' +
          "</div>" +

          '<div class="mt-4" style="display:grid; gap: var(--space-3);">' +
            '<div style="display:flex; align-items:center; gap: var(--space-2);">' +
              '<svg class="icon" aria-hidden="true" style="color: var(--brand-600);"><use href="#i-info"/></svg>' +
              '<span style="font-weight:700; color: var(--text-900); font-size: var(--fs-sm);">Required columns</span>' +
            "</div>" +
            '<div class="card" style="overflow:hidden; box-shadow:none;">' +
              '<table class="table" aria-label="Example of required columns">' +
                "<thead><tr><th>Name</th><th>Number</th></tr></thead>" +
                "<tbody>" +
                  "<tr><td>Rahul Sharma</td><td class=\"table__num\">9876543210</td></tr>" +
                  "<tr><td>Priya Singh</td><td class=\"table__num\">9876543211</td></tr>" +
                "</tbody>" +
              "</table>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>";

    bindUpload();
  }

  function bindUpload() {
    var zone = document.getElementById("uploadZone");
    var input = document.getElementById("fileInput");

    ["dragenter", "dragover"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) {
        e.preventDefault();
        zone.classList.add("upload--dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      zone.addEventListener(ev, function (e) {
        e.preventDefault();
        zone.classList.remove("upload--dragover");
      });
    });
    zone.addEventListener("drop", function (e) {
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFile(file);
    });
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (file) handleFile(file);
    });
  }

  function handleFile(file) {
    var ext = (file.name.split(".").pop() || "").toLowerCase();
    if ([".csv", ".xls", ".xlsx"].indexOf("." + ext) === -1) {
      UI.toast("Please choose a CSV, XLS or XLSX file.", "error");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      UI.toast("File is too large (max " + MAX_FILE_MB + " MB).", "error");
      return;
    }

    wizardEl.setAttribute("aria-busy", "true");
    var reader = new FileReader();
    reader.onload = function () {
      var rows;
      if (ext === "csv") {
        rows = Store.csvToRows(String(reader.result || ""));
        if (!rows.length) {
          wizardEl.removeAttribute("aria-busy");
          UI.toast("No contacts found in that file. Check that it has Name and Number columns.", "error");
          return;
        }
      } else {
        /* DEMO: real .xls/.xlsx parsing happens on the backend and the
           server returns parsed rows. For this frontend demo we generate
           a representative sample so the validation flow is fully usable. */
        rows = simulateXlsxRows(file.name);
      }
      finishUpload(file.name, rows);
      wizardEl.removeAttribute("aria-busy");
    };
    reader.onerror = function () {
      wizardEl.removeAttribute("aria-busy");
      UI.toast("Could not read that file. Please try again.", "error");
    };
    if (ext === "csv") reader.readAsText(file);
    else reader.readAsArrayBuffer(file);
  }

  /* Demo-only sample rows for spreadsheet formats (see handleFile) */
  function simulateXlsxRows(fileName) {
    var NAMES = [
      "Rahul Sharma", "Priya Singh", "Amit Verma", "Sneha Patel", "Vikram Mehta",
      "Anjali Gupta", "Rohan Joshi", "Kavita Nair", "Arjun Reddy", "Pooja Iyer",
      "Sanjay Kumar", "Neha Kapoor", "Deepak Malhotra", "Ritu Agarwal", "Manish Tiwari"
    ];
    var rows = [];
    for (var i = 0; i < 250; i++) {
      var name = NAMES[i % NAMES.length];
      var number = "9" + String(8100000000 + i * 37).slice(0, 9);
      // intentionally inject a handful of issues so the problems panel shows
      if (i === 24) number = "";
      if (i === 51) number = "1234";
      if (i === 77) number = "9810000005";
      if (i === 91) name = "";
      if (i === 108) number = "99999";
      if (i === 120) number = "not-a-number";
      if (i === 133) number = "9810000005"; // duplicate of row 77
      if (i === 149) name = "";
      if (i === 160) number = "999";
      if (i === 177) number = "9812000034";
      if (i === 190) number = "9812000034"; // duplicate
      if (i === 205) number = "";
      if (i === 215) number = "";          // missing
      if (i === 228) number = "55";        // invalid
      rows.push({ name: name, number: number });
    }
    return rows;
  }

  function finishUpload(fileName, rows) {
    flow.fileName = fileName;
    Store.api.validateContacts(rows).then(function (result) {
      flow.ready = result.ready;
      flow.problems = result.problems;
      flow.previewName = result.ready.length ? result.ready[0].name : "Rahul Sharma";
      renderStep1Loaded();
    });
  }

  function renderStep1Loaded() {
    var total = flow.ready.length + flow.problems.length;
    var problemsHtml = "";

    if (flow.problems.length) {
      var rows = flow.problems.map(function (p) {
        var who = p.name ? UI.escapeHtml(p.name) : "Row " + p.row;
        return (
          '<div class="problems__row">' +
            "<code>" + p.row + "</code>" +
            "<span>" + who + "</span>" +
            '<span class="problems__reason">' + UI.escapeHtml(p.reason) + "</span>" +
          "</div>"
        );
      }).join("");

      problemsHtml =
        '<details class="problems">' +
          '<summary>' +
            '<svg class="icon" aria-hidden="true" style="color: var(--status-warn-text);"><use href="#i-alert"/></svg>' +
            "<span>" + flow.problems.length + " contacts need attention</span>" +
            '<svg class="icon chev" aria-hidden="true"><use href="#i-chevron-down"/></svg>' +
          "</summary>" +
          '<div class="problems__list">' + rows + "</div>" +
        "</details>";
    }

    wizardEl.innerHTML =
      '<section aria-label="Contacts ready">' +
        '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Contacts added</h1>' +
        '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
          "Here's what we found in your file." +
        "</p>" +

        '<div class="card card--pad filesummary">' +
          '<div class="filesummary__head">' +
            '<span class="filesummary__file" aria-hidden="true"><svg class="icon"><use href="#i-file-check"/></svg></span>' +
            '<div style="min-width:0;">' +
              '<div class="filesummary__name">' + UI.escapeHtml(flow.fileName) + "</div>" +
              '<div class="filesummary__count">' + total + " contacts found</div>" +
            "</div>" +
          "</div>" +

          '<div class="validrow">' +
            '<div class="validrow__main">' +
              '<span class="validrow__label">' + flow.ready.length + " Ready</span>" +
              '<span class="validrow__nums">' +
                '<span style="color: var(--status-success-text); font-weight:700;">' + flow.ready.length + ' <span class="text-muted" style="font-weight:600;">valid</span></span>' +
                '<span style="color: var(--status-warn-text); font-weight:700;">' + flow.problems.length + ' <span class="text-muted" style="font-weight:600;">need attention</span></span>' +
              "</span>" +
            "</div>" +
          "</div>" +

          (problemsHtml || "") +

          '<div class="filesummary__actions">' +
            '<button type="button" class="btn btn--secondary" id="uploadAnother">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-refresh"/></svg>Upload Another File' +
            "</button>" +
            (flow.ready.length
              ? '<button type="button" class="btn btn--primary" id="continueStep">Continue with ' + flow.ready.length + " Valid Contacts" +
                  '<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>'
              : '<p class="text-muted" style="font-size: var(--fs-sm);">Add a file with valid contacts to continue.</p>') +
          "</div>" +
        "</div>" +
      "</section>";

    document.getElementById("uploadAnother").addEventListener("click", function () {
      flow.ready = [];
      flow.problems = [];
      flow.fileName = null;
      renderStep1();
    });

    var cont = document.getElementById("continueStep");
    if (cont) {
      cont.addEventListener("click", function () {
        setStep(2);
        renderStep2();
      });
    }
  }

  /* ============================================================
     Step 2 — Message & Start
     ============================================================ */
  function renderStep2() {
    var s = Store.state;
    var tpls = s.templates;

    // pick default template (or keep existing message)
    if (!flow.message) {
      var t = tpls.find(function (x) { return x.id === DEFAULT_TPL; }) || tpls[0];
      flow.message = t ? t.body : "";
      flow.activeTpl = t ? t.id : null;
    }

    wizardEl.innerHTML =
      '<section aria-label="Step 2 of 2: Message and start">' +
        '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Write your message</h1>' +
        '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
          "Pick a template or write your own. You can start the automation right from here." +
        "</p>" +

        '<div class="split">' +

          '<div class="split__left" style="display:flex; flex-direction:column; gap: var(--section-gap);">' +

            '<div class="card card--pad">' +
              '<label class="field__label" for="autoName">Automation name</label>' +
              '<input class="input mt-2" id="autoName" type="text" value="' + UI.escapeHtml(flow.automationName) + '" placeholder="e.g. August Feedback" autocomplete="off">' +
              '<p class="field__hint mt-2">A short name to find this automation later.</p>' +
            "</div>" +

            '<div class="card card--pad">' +
              '<label class="field__label" for="msgEditor">Your Message</label>' +
              '<textarea class="textarea mt-2" id="msgEditor" placeholder="Type your message here…">' + UI.escapeHtml(flow.message) + "</textarea>" +
              '<p class="field__hint mt-2">' +
                '<span class="preview-token">{name}</span> will automatically be replaced with the customer\'s name.' +
              "</p>" +
            "</div>" +

            '<div>' +
              '<h3 class="section-title" style="margin-bottom: var(--space-3);">Saved Templates</h3>' +
              '<div class="chips" id="tplChips"></div>' +
              '<div id="newTplPanel" hidden></div>' +
            "</div>" +

          "</div>" +

          '<div class="split__right">' +

            '<div class="preview-card" aria-label="Message preview">' +
              '<div class="preview-card__head">' +
                '<span class="avatar" aria-hidden="true">' + UI.escapeHtml(UI.initial(flow.previewName)) + "</span>" +
                '<div style="min-width:0;">' +
                  '<div class="preview-card__who">Preview for <span id="previewName">' + UI.escapeHtml(flow.previewName) + "</span></div>" +
                  '<div class="preview-card__note">How the message will look to this contact</div>' +
                "</div>" +
              "</div>" +
              '<div class="bubble">' +
                '<div id="previewBody">' + renderPreviewBody(flow.message, flow.previewName) + "</div>" +
                '<span class="bubble__time">Today</span>' +
              "</div>" +
            "</div>" +

            '<div class="summary">' +
              '<div style="font-weight:800; color: var(--text-900); font-size: var(--fs-h3);">Ready to Start</div>' +
              '<dl class="summary__rows">' +
                '<div class="summary__row"><dt>Contacts</dt><dd><span class="stat__value">' + flow.ready.length + "</span></dd></div>" +
                '<div class="summary__row"><dt>Type</dt><dd id="summaryType">' + UI.escapeHtml(flow.automationName) + "</dd></div>" +
                '<div class="summary__row"><dt>WhatsApp</dt><dd id="summaryConn">' +
                  '<span class="dot dot--success" aria-hidden="true"></span>Connected' +
                "</dd></div>" +
              "</dl>" +
            "</div>" +

          "</div>" +
        "</div>" +

        '<div class="sticky-actions">' +
          '<button type="button" class="btn btn--secondary" id="backStep2">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-arrow-left"/></svg>Back' +
          "</button>" +
          '<button type="button" class="btn btn--primary btn--lg" id="startBtn">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-send"/></svg>Start Automation' +
          "</button>" +
        "</div>" +
      "</section>";

    var editor = document.getElementById("msgEditor");
    var nameInput = document.getElementById("autoName");
    var previewBody = document.getElementById("previewBody");
    var previewName = document.getElementById("previewName");
    var summaryType = document.getElementById("summaryType");
    var chipsEl = document.getElementById("tplChips");
    var newPanel = document.getElementById("newTplPanel");

    function refreshPreview() {
      previewBody.innerHTML = renderPreviewBody(editor.value, flow.previewName);
    }

    editor.addEventListener("input", function () {
      flow.message = editor.value;
      flow.activeTpl = null;
      refreshPreview();
      syncChips();
    });

    nameInput.addEventListener("input", function () {
      flow.automationName = nameInput.value.trim() || "Feedback Request";
      summaryType.textContent = flow.automationName;
    });

    function onChip(tpl, isNew) {
      if (isNew) {
        renderNewTemplatePanel(newPanel, Store.state.templates, function (saved) {
          flow.message = saved.body;
          flow.activeTpl = saved.id;
          editor.value = saved.body;
          refreshPreview();
          // re-render chips so the new template appears in the list
          Templates.renderChips(chipsEl, Store.state.templates, flow.activeTpl, onChip);
          UI.toast("Template saved.", "success");
        });
      } else if (tpl) {
        flow.message = tpl.body;
        flow.activeTpl = tpl.id;
        editor.value = tpl.body;
        refreshPreview();
        syncChips();
      }
    }

    Templates.renderChips(chipsEl, s.templates, flow.activeTpl, onChip);

    function syncChips() {
      UI.qsa(".chip[data-tpl-id]", chipsEl).forEach(function (chip) {
        var id = chip.getAttribute("data-tpl-id");
        chip.setAttribute("aria-pressed", String(id === flow.activeTpl));
      });
    }

    // WhatsApp connection row
    Store.api.getWhatsAppStatus().then(function (res) {
      var conn = document.getElementById("summaryConn");
      if (conn) {
        conn.innerHTML = res.connected
          ? '<span class="dot dot--success" aria-hidden="true"></span>Connected'
          : '<span class="dot dot--error" aria-hidden="true"></span>Not connected';
      }
    });

    document.getElementById("backStep2").addEventListener("click", function () {
      setStep(1);
      // keep the uploaded file if there is one
      if (flow.fileName && flow.ready.length) renderStep1Loaded();
      else renderStep1();
    });

    document.getElementById("startBtn").addEventListener("click", confirmAndStart);
  }

  function renderPreviewBody(message, name) {
    var body = String(message || "")
      .split(/\{name\}/g)
      .map(function (part, i) {
        if (i === 0) return UI.escapeHtml(part);
        return '<span class="preview-token">' + UI.escapeHtml(name) + "</span>" + UI.escapeHtml(part);
      })
      .join("")
      .split("\n")
      .map(function (line) { return "<p>" + line + "</p>"; })
      .join("");
    return body || "<p><em style='color: var(--text-400);'>Your message preview will appear here…</em></p>";
  }

  function renderNewTemplatePanel(container, templates, onSaved) {
    var html =
      '<div class="card card--pad mt-3">' +
        '<label class="field__label" for="newTplName">Template name</label>' +
        '<input class="input mt-2" id="newTplName" type="text" placeholder="e.g. Festive Greeting">' +
        '<label class="field__label mt-4" for="newTplBody">Message</label>' +
        '<textarea class="textarea textarea--compact mt-2" id="newTplBody" placeholder="Hi {name}, …"></textarea>' +
        '<div class="mt-3" style="display:flex; gap: var(--space-3); flex-wrap: wrap;">' +
          '<button type="button" class="btn btn--primary btn--sm" id="saveTpl">Save Template</button>' +
          '<button type="button" class="btn btn--ghost btn--sm" id="cancelTpl">Cancel</button>' +
        "</div>" +
      "</div>";
    container.hidden = false;
    container.innerHTML = html;

    function close() { container.hidden = true; container.innerHTML = ""; }

    document.getElementById("saveTpl").addEventListener("click", function () {
      var n = document.getElementById("newTplName").value.trim();
      var b = document.getElementById("newTplBody").value.trim();
      if (!n || !b) { UI.toast("Give the template a name and a message.", "error"); return; }
      Store.api.saveTemplate(n, b).then(function (tpl) {
        close();
        onSaved(tpl);
      });
    });
    document.getElementById("cancelTpl").addEventListener("click", close);
  }

  /* ============================================================
     Start with confirmation
     ============================================================ */
  function confirmAndStart() {
    var btn = document.getElementById("startBtn");
    var message = (flow.message || "").trim();

    if (!flow.ready.length) {
      UI.toast("Add contacts before starting.", "error");
      return;
    }
    if (!message) {
      UI.toast("Write a message before starting.", "error");
      return;
    }

    Store.api.getWhatsAppStatus().then(function (res) {
      if (!res.connected) {
        UI.dialog({
          title: "WhatsApp is not connected",
          body:
            "<p>Connect WhatsApp before starting the automation.</p>",
          actions: [
            { label: "Not now", value: "cancel", kind: "secondary" },
            { label: "Connect WhatsApp", value: "connect", kind: "primary" }
          ]
        }).then(function (choice) {
          if (choice === "connect") window.location.href = "settings.html";
        });
        return;
      }

      var count = flow.ready.length;
      UI.dialog({
        title: "Start Automation?",
        body:
          '<p>Your feedback message is ready for <span class="dialog__emph">' + count + " contacts</span>.</p>" +
          '<p class="mt-2" style="font-size: var(--fs-sm); color: var(--text-500);">' +
            "The automation runs on this device until all contacts are processed. You can pause or stop it at any time." +
          "</p>",
        actions: [
          { label: "Cancel", value: "cancel", kind: "secondary" },
          { label: "Yes, Start", value: "start", kind: "primary" }
        ]
      }).then(function (choice) {
        if (choice !== "start") return;
        UI.setLoading(btn, true);
        Store.api.createAutomation({
          name: flow.automationName,
          type: flow.automationName,
          message: message,
          total: count,
          contacts: flow.ready.slice()
        }).then(function (auto) {
          UI.toast("Automation started. Sending messages…", "success");
          window.location.href = "running.html?id=" + encodeURIComponent(auto.id);
        });
      });
    });
  }

  /* ============================================================
     Init
     ============================================================ */
  function init() {
    setStep(1);
    renderStep1();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
