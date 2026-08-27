(function () {
  "use strict";

  var wizardEl = document.getElementById("wizard");
  var stepBar = document.getElementById("stepBar");
  var backBtn = document.getElementById("wizardBack");
  var backLabel = document.getElementById("wizardBackLabel");
  var stepperSteps = document.querySelectorAll(".stepper__step");

  var MAX_FILE_MB = 10;

  var flow = {
    step: 1,
    fileName: "",
    ready: [],      // [{ company, name, email }]
    problems: [],   // [{ row, name, email, reason }]
    previewName: "Rahul Sharma",
    previewCompany: "ABC Corp",
    subject: "",
    message: "",
    template: null
  };

  function setStep(n) {
    flow.step = n;
    stepperSteps.forEach(function (el) {
      var stepNum = parseInt(el.getAttribute("data-step"), 10);
      if (stepNum === n) {
        el.setAttribute("aria-current", "step");
        el.classList.add("stepper__step--active");
        el.classList.remove("stepper__step--done");
      } else if (stepNum < n) {
        el.removeAttribute("aria-current");
        el.classList.add("stepper__step--done");
        el.classList.remove("stepper__step--active");
      } else {
        el.removeAttribute("aria-current");
        el.classList.remove("stepper__step--done");
        el.classList.remove("stepper__step--active");
      }
    });

    stepBar.classList.toggle("stepper__bar--full", n === 2);

    if (n === 1) {
      backBtn.setAttribute("aria-label", "Back to Email Automation");
      backLabel.textContent = "Email Automation";
    } else {
      backBtn.setAttribute("aria-label", "Back to contacts step");
      backLabel.textContent = "Step 1 · Contacts";
    }
  }

  backBtn.addEventListener("click", function () {
    if (flow.step === 2) {
      setStep(1);
      renderStep1Loaded();
    } else {
      window.location.href = "email.html";
    }
  });

  /* ============================================================
     STEP 1: CONTACTS
     ============================================================ */
  function renderStep1() {
    wizardEl.innerHTML =
      '<section aria-label="Upload contacts">' +
        '<div style="max-width: 600px; margin: 0 auto;">' +
          '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Add Recipients</h1>' +
          '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
            "Upload a file containing the people you want to email." +
          "</p>" +

          '<div class="card card--pad upload" id="uploadZone" tabindex="0" role="button" aria-label="Upload file area" style="text-align: center; padding: 48px 24px; border: 2px dashed var(--brand-500); border-radius: var(--radius-lg); cursor: pointer; transition: all 0.2s; background: var(--brand-50);">' +
            '<div class="upload__icon" aria-hidden="true" style="margin-bottom: 20px; color: var(--brand-600); display: flex; justify-content: center;">' +
              '<div style="background: white; padding: 16px; border-radius: 50%; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">' +
                '<svg class="icon" style="width: 32px; height: 32px;"><use href="#i-upload"/></svg>' +
              '</div>' +
            "</div>" +
            '<div class="upload__text" style="display: flex; flex-direction: column; align-items: center; gap: 8px;">' +
              '<span class="upload__title" style="font-size: var(--fs-lg); font-weight: 700; color: var(--text-900);">Drag and drop your CSV file here</span>' +
              '<span class="upload__sub" style="color: var(--text-500); font-size: var(--fs-sm);">or click below to browse your files</span>' +
              '<label class="btn btn--primary" for="fileInput" style="margin-top: 16px; padding: 12px 32px; font-size: var(--fs-base); font-weight: 600; cursor: pointer; box-shadow: 0 4px 12px rgba(11, 107, 79, 0.2);">Choose File</label>' +
            "</div>" +
            '<input type="file" id="fileInput" accept=".csv" class="visually-hidden">' +
          "</div>" +

          '<div class="mt-4" style="display:grid; gap: var(--space-3);">' +
            '<div style="display:flex; align-items:center; gap: var(--space-2);">' +
              '<svg class="icon" aria-hidden="true" style="color: var(--brand-600);"><use href="#i-info"/></svg>' +
              '<span style="font-weight:700; color: var(--text-900); font-size: var(--fs-sm);">Required columns</span>' +
            "</div>" +
            '<div class="card" style="overflow:hidden; box-shadow:none;">' +
              '<table class="table" aria-label="Example of required columns">' +
                "<thead><tr><th>Company</th><th>HR Name</th><th>Email</th></tr></thead>" +
                "<tbody>" +
                  "<tr><td>Ford India</td><td>Karan Malhotra</td><td class=\"table__num\">amansi@example.com</td></tr>" +
                  "<tr><td>Kia India</td><td>Ashish Verma</td><td class=\"table__num\">awsmsi@example.com</td></tr>" +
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
    if (ext !== "csv") {
      UI.toast("Please choose a CSV file.", "error");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      UI.toast("File is too large (max " + MAX_FILE_MB + " MB).", "error");
      return;
    }

    wizardEl.setAttribute("aria-busy", "true");
    
    var reader = new FileReader();
    reader.onload = function (e) {
      var text = e.target.result;
      var rawRows = Store.csvToEmailRows(text);
      finishUpload(file.name, rawRows);
      wizardEl.removeAttribute("aria-busy");
    };
    reader.onerror = function () {
      UI.toast("Could not read file.", "error");
      wizardEl.removeAttribute("aria-busy");
    };
    reader.readAsText(file);
  }
  
  function validateEmailRows(rows) {
    var ready = [];
    var problems = [];
    var seen = {};
    rows.forEach(function (row, i) {
      var line = i + 2; 
      var name = String(row.name || "").trim();
      var email = String(row.email || "").trim();
      var company = String(row.company || "").trim();
      var reason = null;

      if (!name) reason = "Missing name";
      else if (!email) reason = "Missing email";
      else if (email.indexOf("@") === -1) reason = "Email does not look correct";
      else if (seen[email]) reason = "Duplicate email";
      else seen[email] = true;

      if (reason) {
        problems.push({ row: line, reason: reason, name: name, email: email, company: company });
      } else {
        ready.push({ name: name, email: email, company: company });
      }
    });
    return { ready: ready, problems: problems };
  }

  function finishUpload(fileName, rows) {
    flow.fileName = fileName;
    var result = validateEmailRows(rows);
    flow.ready = result.ready;
    flow.problems = result.problems;
    if (flow.ready.length) {
      flow.previewName = flow.ready[0].name;
      flow.previewCompany = flow.ready[0].company || "Your Company";
    }
    renderStep1Loaded();
  }

  function renderStep1Loaded() {
    var total = flow.ready.length + flow.problems.length;
    var problemsHtml = "";

    if (flow.problems.length) {
      var rows = flow.problems.map(function (p) {
        var who = p.name ? UI.escapeHtml(p.name) : "Row " + p.row;
        return (
          '<div class="problems__row">' +
            "<code>Row " + p.row + "</code>" +
            '<span class="problems__reason" style="color: var(--status-warn-text); font-weight: 500;">' + UI.escapeHtml(p.reason) + "</span>" +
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
        '<div style="max-width: 600px; margin: 0 auto;">' +
          '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Contacts added</h1>' +
          '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
            "Here is what we found in your file." +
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
                  '<span style="color: var(--status-success-text); font-weight:700;">' + flow.ready.length + ' <span class="text-muted" style="font-weight:500;">valid contacts</span></span>' +
                  (flow.problems.length ? '<span style="color: var(--status-warn-text); font-weight:700;">' + flow.problems.length + ' <span class="text-muted" style="font-weight:500;">need attention</span></span>' : "") +
                "</span>" +
              "</div>" +
              '<div class="validrow__bar" aria-hidden="true">' +
                '<div class="validrow__fill validrow__fill--ready" style="width:' + (total ? flow.ready.length / total * 100 : 0) + '%;"></div>' +
                '<div class="validrow__fill validrow__fill--prob" style="width:' + (total ? flow.problems.length / total * 100 : 0) + '%;"></div>' +
              "</div>" +
            "</div>" +
            
            problemsHtml +
            
          "</div>" +
          
          '<div style="margin-top: var(--space-5); display: flex; flex-direction: column; gap: var(--space-3);">' +
            '<button type="button" class="btn btn--primary btn--lg" id="btnContinue" ' + (!flow.ready.length ? "disabled" : "") + ">Continue with " + flow.ready.length + " Valid Contacts</button>" +
            '<button type="button" class="btn btn--secondary btn--lg" id="btnReupload">Upload Another File</button>' +
          "</div>" +
        "</div>" +
      "</section>";

    document.getElementById("btnReupload").addEventListener("click", function () {
      flow.fileName = "";
      flow.ready = [];
      flow.problems = [];
      renderStep1();
    });

    var btnContinue = document.getElementById("btnContinue");
    if (btnContinue) {
      btnContinue.addEventListener("click", function () {
        setStep(2);
        renderStep2();
      });
    }
  }

  /* ============================================================
     STEP 2: MESSAGE & START
     ============================================================ */
  function renderStep2() {
    Store.api.getEmailSettings().then(function(res) {
      var conf = {email: res.email || "Unknown"};
      
      wizardEl.innerHTML =
        '<section aria-label="Create your email">' +
          '<h1 class="page-head__title" style="font-size: var(--fs-h2);">Create Your Email</h1>' +
          '<p class="page-head__sub" style="margin-top: var(--space-2); margin-bottom: var(--space-5);">' +
            "Write your message and see how it looks before sending." +
          "</p>" +

          '<div class="splitview" style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-6); align-items: start;">' +
            '<div class="splitview__col splitview__col--editor" style="background: var(--bg-surface); padding: var(--space-5); border-radius: var(--radius-lg); box-shadow: var(--shadow-md); border: 1px solid var(--border-strong);">' +
              
              '<div class="form-group" style="margin-bottom: var(--space-5);">' +
                '<label class="form-label" for="inpSubject" style="font-weight: 600; color: var(--text-900); font-size: var(--fs-base);">Email Subject</label>' +
                '<input type="text" class="form-control" id="inpSubject" placeholder="e.g. Question regarding hiring" value="' + UI.escapeHtml(flow.subject) + '" style="font-size: var(--fs-base); padding: 12px 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color); width: 100%; box-sizing: border-box; display: block; box-shadow: inset 0 1px 3px rgba(0,0,0,0.02);">' +
              '</div>' +

              '<div class="form-group">' +
                '<div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:var(--space-3);">' +
                  '<label class="form-label" for="msgBody" style="margin:0; font-weight: 600; color: var(--text-900); font-size: var(--fs-base);">Your Message</label>' +
                  '<span style="font-size: 13px; color: var(--text-500);">Use <code style="color: var(--brand-600); background: var(--brand-50); padding: 2px 6px; border-radius: 4px; font-weight: 600;">{name}</code> or <code style="color: var(--brand-600); background: var(--brand-50); padding: 2px 6px; border-radius: 4px; font-weight: 600;">{company}</code></span>' +
                '</div>' +
                
                '<div style="border: 1px solid var(--border-strong); border-radius: var(--radius-md); overflow: hidden; background: var(--bg-app); box-shadow: inset 0 1px 3px rgba(0,0,0,0.02);">' +
                  '<div style="background: var(--bg-subtle); padding: 10px 16px; border-bottom: 1px solid var(--border-strong); display: flex; gap: var(--space-2); flex-wrap: wrap;">' +
                    '<button type="button" class="btn btn--sm btn--ghost" style="font-size: 13px; font-weight: 600; color: var(--brand-600); background: var(--brand-50);" data-template="feedback">Feedback Request</button>' +
                    '<button type="button" class="btn btn--sm btn--ghost" style="font-size: 13px; font-weight: 600; color: var(--brand-600); background: var(--brand-50);" data-template="approach">Approach Request</button>' +
                    '<button type="button" class="btn btn--sm btn--ghost" style="font-size: 13px; font-weight: 600; color: var(--brand-600); background: var(--brand-50);" data-template="followup">Follow-up</button>' +
                    '<button type="button" class="btn btn--sm btn--ghost" style="font-size: 13px; font-weight: 600; color: var(--brand-600); background: var(--brand-50);" data-template="intro">Introduction</button>' +
                    '<button type="button" class="btn btn--sm btn--ghost" style="font-size: 13px; font-weight: 600; color: var(--text-600); background: rgba(255,255,255,0.05);" data-template="custom">Customize</button>' +
                  '</div>' +
                  '<textarea id="msgBody" class="form-control" placeholder="Type your email here..." style="background: transparent; border: none; border-radius: 0; box-shadow: none; resize: vertical; min-height: 250px; padding: 16px; font-size: 15px; line-height: 1.6; width: 100%; box-sizing: border-box;">' + UI.escapeHtml(flow.message) + '</textarea>' +
                '</div>' +
              '</div>' +

            "</div>" +

            '<div class="splitview__col splitview__col--preview">' +
              '<div style="position: sticky; top: var(--space-6);">' +
                '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: var(--space-3);">' +
                  '<svg class="icon" style="color: var(--brand-600);"><use href="#i-eye"/></svg>' +
                  '<h3 class="section-title" style="font-size: var(--fs-base); margin: 0; font-weight: 600;">Live Preview</h3>' +
                '</div>' +
                '<div class="card" style="overflow:hidden; box-shadow: var(--shadow-lg); border: 1px solid var(--border-strong); border-radius: var(--radius-lg);">' +
                  
                  '<div style="padding: var(--space-4); border-bottom: 1px solid var(--border-strong); background: var(--bg-subtle);">' +
                    '<div style="display: grid; grid-template-columns: 65px 1fr; gap: var(--space-2); margin-bottom: 6px; font-size: 14px;">' +
                      '<div style="color: var(--text-500);">From:</div>' +
                      '<div style="color: var(--text-900);"><strong>Your Account</strong> <span style="color: var(--text-500);">&lt;' + UI.escapeHtml(conf.email) + '&gt;</span></div>' +
                    '</div>' +
                    '<div style="display: grid; grid-template-columns: 65px 1fr; gap: var(--space-2); margin-bottom: 16px; font-size: 14px;">' +
                      '<div style="color: var(--text-500);">To:</div>' +
                      '<div style="color: var(--text-900);"><strong>' + UI.escapeHtml(flow.previewName) + '</strong></div>' +
                    '</div>' +
                    '<div style="display: grid; grid-template-columns: 65px 1fr; gap: var(--space-2); font-size: 15px; font-weight: 600; color: var(--text-900); padding-top: 12px; border-top: 1px solid rgba(0,0,0,0.05);">' +
                      '<div style="color: var(--text-500); font-weight: 400; font-size: 14px;">Subject:</div>' +
                      '<div id="prevSubject" style="line-height: 1.4; word-break: break-word;"></div>' +
                    '</div>' +
                  '</div>' +

                  '<div style="padding: var(--space-4); font-size: 15px; color: var(--text-700); line-height: 1.6; white-space: pre-wrap; min-height: 180px; background: transparent;" id="prevBody">' +
                  '</div>' +
                  
                  '<div style="padding: 12px 16px; font-size: 13px; font-weight: 500; color: var(--brand-700); border-top: 1px solid var(--brand-100); background: var(--brand-50); display: flex; align-items: center; gap: 8px;">' +
                    '<svg class="icon" style="width:16px;height:16px;"><use href="#i-sparkles"/></svg> AI will enhance this message automatically before sending' +
                  '</div>' +
                '</div>' +
              '</div>' +
            "</div>" +
          "</div>" +

          '<div style="background: var(--bg-surface); padding: var(--space-5); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); border: 1px solid var(--border-strong); margin-top: var(--space-6); display: flex; flex-direction: column; align-items: center; text-align: center; max-width: 600px; margin-left: auto; margin-right: auto;">' +
            '<h3 class="section-title" style="margin-bottom: var(--space-4); font-size: var(--fs-h3); font-weight: 700;">Ready to Send?</h3>' +
            
            '<div style="display: flex; gap: var(--space-4); background: var(--bg-subtle); padding: 16px 24px; border-radius: var(--radius-md); width: 100%; margin-bottom: var(--space-5); justify-content: space-around;">' +
              '<div>' +
                '<div style="color: var(--text-500); font-size: 13px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Sending from</div>' +
                '<div style="color: var(--text-900); font-size: 16px; font-weight: 600;">' + UI.escapeHtml(conf.email) + '</div>' +
              '</div>' +
              '<div style="width: 1px; background: var(--border-color);"></div>' +
              '<div>' +
                '<div style="color: var(--text-500); font-size: 13px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Recipients</div>' +
                '<div style="color: var(--brand-600); font-size: 16px; font-weight: 700;">' + flow.ready.length + ' Contacts</div>' +
              '</div>' +
            '</div>' +

            '<div style="display: flex; gap: var(--space-3); width: 100%;">' +
              '<button type="button" class="btn btn--secondary" style="flex: 1; padding: 12px; font-size: 15px; font-weight: 600;" id="btnBackToContacts">Go Back</button>' +
              '<button type="button" class="btn btn--primary" style="flex: 2; padding: 12px; font-size: 15px; font-weight: 600; box-shadow: 0 4px 12px rgba(11, 107, 79, 0.2);" id="btnStartFlow">Start Email Automation</button>' +
            '</div>' +
          '</div>' +
          
        "</section>";

      var inpSubject = document.getElementById("inpSubject");
      var inpBody = document.getElementById("msgBody");
      var prevSubject = document.getElementById("prevSubject");
      var prevBody = document.getElementById("prevBody");

      function updatePreview() {
        flow.subject = inpSubject.value;
        flow.message = inpBody.value;
        prevSubject.textContent = flow.subject || "(No subject)";
        
        var txt = flow.message;
        if (!txt) {
          prevBody.innerHTML = '<span style="color: var(--text-400); font-style: italic;">Your email content will appear here...</span>';
        } else {
          txt = txt.replace(/{name}/gi, flow.previewName).replace(/{company}/gi, flow.previewCompany);
          prevBody.textContent = txt;
        }
      }

      inpSubject.addEventListener("input", updatePreview);
      inpBody.addEventListener("input", updatePreview);
      updatePreview();

      // Template logic
      var templates = {
        feedback: {
          subject: "Feedback on your experience with {company}",
          body: "Hi {name},\n\nWe hope you had a great experience with us. We'd love to hear your thoughts!\n\nPlease reply to this email with your feedback.\n\nBest regards,"
        },
        approach: {
          subject: "Quick question regarding {company}",
          body: "Hi {name},\n\nI am reaching out regarding {company}. Could we connect briefly?\n\nBest regards,"
        },
        followup: {
          subject: "Following up: {company}",
          body: "Hi {name},\n\nJust bubbling this up to the top of your inbox. Let me know if you have any questions!\n\nThanks,"
        },
        intro: {
          subject: "Introduction: {company}",
          body: "Hi {name},\n\nI wanted to briefly introduce myself and see if there's any synergy between our teams at {company}.\n\nLooking forward to connecting."
        }
      };

      var templateBtns = document.querySelectorAll("[data-template]");
      templateBtns.forEach(function(btn) {
        btn.addEventListener("click", function() {
          var tpl = this.getAttribute("data-template");
          if (tpl === "custom") {
             inpSubject.value = "";
             inpBody.value = "";
          } else if (templates[tpl]) {
             inpSubject.value = templates[tpl].subject;
             inpBody.value = templates[tpl].body;
          }
          updatePreview();
        });
      });

      document.getElementById("btnBackToContacts").addEventListener("click", function() {
        setStep(1);
        renderStep1Loaded();
      });

      document.getElementById("btnStartFlow").addEventListener("click", function() {
        var btn = this;
        if (!flow.message.trim()) {
          UI.toast("Please enter a message.", "error");
          return;
        }

        UI.dialog({
          title: "Start Email Automation?",
          body: 
            '<p>Your email will be sent to <strong>' + flow.ready.length + ' recipients</strong>.</p>' +
            '<p style="margin-top: var(--space-2);">Sending from:<br><strong>' + UI.escapeHtml(conf.email) + '</strong></p>',
          actions: [
            { label: "Cancel", value: "cancel", kind: "secondary" },
            { label: "Yes, Start", value: "start", kind: "primary" }
          ]
        }).then(function (val) {
          if (val === "start") {
            UI.setLoading(btn, true);
            
            // Call API
            Store.api.createEmailAutomation({
              subject: flow.subject || "Email Automation",
              message: flow.message,
              contacts: flow.ready
            }).then(function(res) {
              if (res.id) {
                window.location.href = "running-email.html?id=" + res.id;
              } else {
                UI.toast("Failed to start automation.", "error");
                UI.setLoading(btn, false);
              }
            }).catch(function() {
              UI.toast("Error communicating with server.", "error");
              UI.setLoading(btn, false);
            });
          }
        });
      });

    }).catch(function() {
      UI.toast("Failed to load email settings.", "error");
    });
  }

  // Init
  setStep(1);
  renderStep1();

})();
