(function () {
  "use strict";

  var setupCard = document.getElementById("emailSetupCard");
  var headerActions = document.getElementById("headerActions");
  var recentAutomations = document.getElementById("recentAutomations");

  function renderNotConnected() {
    setupCard.innerHTML =
      '<div class="card card--pad" style="border: 2px dashed var(--brand-300); background: var(--brand-50); text-align: center; max-width: 600px; margin: 0 auto;">' +
        '<div style="margin-bottom: var(--space-3);">' +
          '<span class="badge badge--warn" style="font-size: var(--fs-sm);">' +
            '<span class="dot dot--warn" aria-hidden="true"></span>' +
            'Your sender email is not connected' +
          '</span>' +
        '</div>' +
        '<h2 class="section-title" style="margin-bottom: var(--space-2);">Connect an email to start sending automations.</h2>' +
        '<p class="text-muted" style="margin-bottom: var(--space-4);">We need to know which email address you want to send from.</p>' +
        '<button type="button" class="btn btn--primary btn--lg" id="btnConnectEmail">Connect Email</button>' +
      '</div>' +
      '<div style="margin-top: var(--space-6); max-width: 600px; margin-left: auto; margin-right: auto; padding: var(--space-4); background: var(--surface-100); border-radius: var(--radius-lg);">' +
        '<h3 style="font-size: var(--fs-base); font-weight: 600; margin-bottom: var(--space-3);">How it works</h3>' +
        '<ol style="padding-left: var(--space-4); margin: 0; color: var(--text-600); display: flex; flex-direction: column; gap: var(--space-2);">' +
          '<li><strong>Connect your email</strong> so we can send on your behalf.</li>' +
          '<li><strong>Add your contacts</strong> by uploading a simple file.</li>' +
          '<li><strong>Write your email</strong> using our simple editor.</li>' +
          '<li><strong>Start your automation</strong> and let us do the rest.</li>' +
        '</ol>' +
      '</div>';

    document.getElementById("btnConnectEmail").addEventListener("click", showProviderSelection);
  }

  function renderConnected(email) {
    setupCard.innerHTML =
      '<div class="card card--pad" style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex-wrap: wrap;">' +
        '<div style="display: flex; align-items: center; gap: var(--space-3);">' +
          '<div style="width: 48px; height: 48px; border-radius: 50%; background: var(--status-success-bg); color: var(--status-success-text); display: flex; align-items: center; justify-content: center;">' +
            '<svg class="icon"><use href="#i-check"/></svg>' +
          '</div>' +
          '<div>' +
            '<div style="font-weight: 700; color: var(--text-900); display: flex; align-items: center; gap: var(--space-2);">' +
              'Email Connected <span class="badge badge--success" style="padding: 2px 6px; font-size: 10px;">Ready</span>' +
            '</div>' +
            '<div style="color: var(--text-500); font-size: var(--fs-sm); margin-top: 2px;">' + UI.escapeHtml(email) + '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn btn--secondary" id="btnChangeEmail">Change Email</button>' +
      '</div>';

    document.getElementById("btnChangeEmail").addEventListener("click", function() {
      // Show setup form to overwrite credentials
      showSetupForm();
    });

    headerActions.style.display = "block";
    recentAutomations.style.display = "block";
    
    // Clear skeletons
    document.getElementById("recentList").innerHTML = 
      '<div class="empty-state" style="padding: var(--space-6); text-align: center; color: var(--text-500);">' +
        'No recent automations. Click "New Email Automation" to start.' +
      '</div>';
  }

  function showProviderSelection() {
    setupCard.innerHTML =
      '<div class="card card--pad" style="max-width: 600px; margin: 0 auto;">' +
        '<div style="margin-bottom: var(--space-4); text-align: center;">' +
          '<h2 class="section-title">Which email do you want to use?</h2>' +
          '<p class="text-muted">Select your email provider to continue.</p>' +
        '</div>' +
        '<div style="display: flex; flex-direction: column; gap: var(--space-3);">' +
          
          '<button type="button" class="provider-btn" data-provider="gmail" style="display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-surface); cursor: pointer; text-align: left; transition: all 0.2s;">' +
            '<div style="width: 40px; height: 40px; border-radius: var(--radius-sm); background: #fde8e8; color: #e02424; display: flex; align-items: center; justify-content: center;">' +
              '<svg class="icon"><use href="#i-mail"/></svg>' +
            '</div>' +
            '<div style="flex: 1;">' +
              '<div style="font-weight: 600; color: var(--text-900);">Gmail</div>' +
              '<div style="font-size: var(--fs-sm); color: var(--text-500);">Use your Google account</div>' +
            '</div>' +
            '<svg class="icon" style="color: var(--text-400);"><use href="#i-chevron-right"/></svg>' +
          '</button>' +

          '<button type="button" class="provider-btn" data-provider="other" style="display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); border: 1px solid var(--border-color); border-radius: var(--radius-md); background: var(--bg-surface); cursor: pointer; text-align: left; transition: all 0.2s;">' +
            '<div style="width: 40px; height: 40px; border-radius: var(--radius-sm); background: var(--surface-200); color: var(--text-600); display: flex; align-items: center; justify-content: center;">' +
              '<svg class="icon"><use href="#i-settings"/></svg>' +
            '</div>' +
            '<div style="flex: 1;">' +
              '<div style="font-weight: 600; color: var(--text-900);">Other Email</div>' +
              '<div style="font-size: var(--fs-sm); color: var(--text-500);">Use another email address</div>' +
            '</div>' +
            '<svg class="icon" style="color: var(--text-400);"><use href="#i-chevron-right"/></svg>' +
          '</button>' +

        '</div>' +
        '<div style="margin-top: var(--space-4); text-align: center;">' +
          '<button type="button" class="btn btn--ghost" id="btnCancelProvider">Cancel</button>' +
        '</div>' +
      '</div>';

    // Hover effects for the buttons
    var btns = document.querySelectorAll('.provider-btn');
    btns.forEach(function(btn) {
      btn.addEventListener('mouseenter', function() { this.style.borderColor = 'var(--brand-500)'; });
      btn.addEventListener('mouseleave', function() { this.style.borderColor = 'var(--border-color)'; });
      btn.addEventListener('click', function() {
        showSetupForm();
      });
    });

    document.getElementById("btnCancelProvider").addEventListener("click", checkStatus);
  }

  function showSetupForm() {
    setupCard.innerHTML =
      '<div class="card card--pad" style="max-width: 600px; margin: 0 auto;">' +
        '<div style="margin-bottom: var(--space-4);">' +
          '<h2 class="section-title">Connect your email</h2>' +
          '<p class="text-muted">Enter your connection details.</p>' +
        '</div>' +
        
        '<form id="emailSetupForm">' +
          '<div class="form-group" style="margin-bottom: var(--space-4);">' +
            '<div class="hover-trigger">' +
              '<label class="form-label" for="inpEmail">Email address</label>' +
              '<p class="text-muted hover-content" style="font-size: var(--fs-sm);">This is the email you want to send from.</p>' +
            '</div>' +
            '<input type="email" class="form-control" id="inpEmail" placeholder="e.g. school@gmail.com" required>' +
          '</div>' +

          '<div class="form-group" style="margin-bottom: var(--space-4);">' +
            '<div class="hover-trigger">' +
              '<div style="display: flex; justify-content: space-between; align-items: baseline;">' +
                '<label class="form-label" for="inpPass">App Password</label>' +
                '<a href="https://youtu.be/N_J3HCATA1c?si=6PcaL3X3KG_NQcMd" target="_blank" class="text-brand" style="font-size: var(--fs-sm); font-weight: 500;">Help</a>' +
              '</div>' +
              '<p class="text-muted hover-content" style="font-size: var(--fs-sm);">Use your Google App Password (not your normal password).</p>' +
            '</div>' +
            '<input type="password" class="form-control" id="inpPass" placeholder="e.g. abcd efgh ijkl mnop" required>' +
          '</div>' +
          
          '<div class="form-group" style="margin-bottom: var(--space-4);">' +
            '<div class="hover-trigger">' +
              '<div style="display: flex; justify-content: space-between; align-items: baseline;">' +
                '<label class="form-label">Groq API Key (AI Key)</label>' +
                '<a href="https://console.groq.com/keys" target="_blank" class="text-brand" style="font-size: var(--fs-sm); font-weight: 500;">Help</a>' +
              '</div>' +
              '<p class="text-muted hover-content" style="font-size: var(--fs-sm);">This helps the AI write personalized emails for you.</p>' +
            '</div>' +
            '<div id="groqKeysContainer" style="display: flex; flex-direction: column; gap: var(--space-2); margin-bottom: var(--space-3);">' +
              '<input type="password" class="form-control inp-groq" placeholder="e.g. gsk_..." required>' +
            '</div>' +
            '<button type="button" class="btn btn--ghost btn--sm" id="btnAddGroq" style="padding: 0; display: inline-flex; align-items: center; gap: 4px;">' +
              '<svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg> Add one more API key' +
            '</button>' +
          '</div>' +

          '<hr style="border: none; border-top: 1px solid var(--border-color); margin: var(--space-4) 0;">' +

          '<div style="display: flex; gap: var(--space-3); justify-content: flex-end;">' +
            '<button type="button" class="btn btn--secondary" id="btnCancelSetup">Cancel</button>' +
            '<button type="submit" class="btn btn--primary">Connect Email</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.getElementById("btnCancelSetup").addEventListener("click", showProviderSelection);
    
    document.getElementById("btnAddGroq").addEventListener("click", function() {
      var container = document.getElementById("groqKeysContainer");
      
      var wrapper = document.createElement("div");
      wrapper.style.display = "flex";
      wrapper.style.gap = "var(--space-2)";
      wrapper.style.alignItems = "center";

      var input = document.createElement("input");
      input.type = "password";
      input.className = "form-control inp-groq";
      input.placeholder = "e.g. gsk_...";
      input.required = true;
      input.style.flex = "1";

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-icon";
      delBtn.innerHTML = '<svg class="icon" aria-hidden="true" style="width: 20px; height: 20px;"><use href="#i-x"/></svg>';
      delBtn.style.color = "var(--text-400)";
      delBtn.style.padding = "4px";
      delBtn.title = "Remove API Key";
      delBtn.addEventListener("click", function() {
          wrapper.remove();
      });

      wrapper.appendChild(input);
      wrapper.appendChild(delBtn);
      container.appendChild(wrapper);
    });

    document.getElementById("emailSetupForm").addEventListener("submit", function(e) {
      e.preventDefault();
      
      var groqInputs = document.querySelectorAll(".inp-groq");
      var groqKeys = [];
      groqInputs.forEach(function(inp) {
          if (inp.value.trim()) groqKeys.push(inp.value.trim());
      });

      var config = {
        email: document.getElementById("inpEmail").value.trim(),
        app_password: document.getElementById("inpPass").value.trim(),
        groq_keys: groqKeys.join(",")
      };
      
      var btn = this.querySelector('button[type="submit"]');
      btn.textContent = "Connecting...";
      btn.disabled = true;

      Store.api.saveEmailSettings(config).then(function(res) {
        if (res.success) {
          showSuccessScreen(config);
        } else {
          alert("Failed to save settings: " + res.error);
          btn.textContent = "Connect Email";
          btn.disabled = false;
        }
      }).catch(function(err) {
        alert("An error occurred. Please make sure the server is running.");
        btn.textContent = "Connect Email";
        btn.disabled = false;
      });
    });
  }

  function showSuccessScreen(config) {
    setupCard.innerHTML =
      '<div class="card card--pad" style="max-width: 600px; margin: 0 auto; text-align: center;">' +
        '<div style="width: 64px; height: 64px; border-radius: 50%; background: var(--status-success-bg); color: var(--status-success-text); display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-4);">' +
          '<svg class="icon" style="width: 32px; height: 32px;"><use href="#i-check"/></svg>' +
        '</div>' +
        '<h2 class="section-title" style="margin-bottom: var(--space-2);">Email Connected</h2>' +
        '<p class="text-muted" style="margin-bottom: var(--space-4);">Your email is ready to use.</p>' +
        
        '<div style="background: var(--surface-100); padding: var(--space-3); border-radius: var(--radius-md); margin-bottom: var(--space-5); display: inline-block; text-align: left;">' +
          '<div style="font-weight: 600; color: var(--text-900);">' + UI.escapeHtml(config.email) + '</div>' +
        '</div>' +

        '<div style="display: flex; gap: var(--space-3); justify-content: center;">' +
          '<button type="button" class="btn btn--secondary" id="btnSuccessBack">Back to Dashboard</button>' +
          '<a href="create-email.html" class="btn btn--primary">Create Email Automation</a>' +
        '</div>' +
      '</div>';

    document.getElementById("btnSuccessBack").addEventListener("click", checkStatus);
  }

  function checkStatus() {
    headerActions.style.display = "none";
    recentAutomations.style.display = "none";
    
    // Connect to actual backend API instead of localStorage
    Store.api.getEmailSettings().then(function(res) {
      if (res && res.connected) {
        renderConnected(res.email);
      } else {
        renderNotConnected();
      }
    }).catch(function(e) {
      console.error(e);
      renderNotConnected(); // Default to not connected on error
    });
  }

  // Init
  checkStatus();

})();
