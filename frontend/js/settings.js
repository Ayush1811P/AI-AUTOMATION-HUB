/* ============================================================
   AUTOMATION HB — Settings page
   Theme toggle, WhatsApp connection controls, demo reset.
   ============================================================ */
(function () {
  "use strict";

  var toggle = document.getElementById("themeToggle");
  var themeLabel = document.getElementById("themeLabel");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (toggle) {
      toggle.checked = theme === "dark";
      themeLabel.textContent = theme === "dark" ? "Dark" : "Light";
    }
  }

  var settingsPollTimer = null;

  function updateToggleState(isConnected) {
    var toggleBtn = document.getElementById("toggleConnectionBtn");
    var toggleTitle = document.getElementById("toggleConnectionTitle");
    var toggleDesc = document.getElementById("toggleConnectionDesc");
    if (!toggleBtn) return;
    if (isConnected) {
      toggleTitle.textContent = "Disconnect WhatsApp";
      toggleDesc.textContent = "Safely disconnect and log out of the current session.";
      toggleBtn.className = "btn btn--danger-outline";
      toggleBtn.textContent = "Disconnect";
    } else {
      toggleTitle.textContent = "Connect WhatsApp";
      toggleDesc.textContent = "Open a secure browser window to scan the QR code and connect.";
      toggleBtn.className = "btn btn--primary";
      toggleBtn.textContent = "Connect";
    }
  }

  function renderWaStatus() {
    Store.api.getWhatsAppStatus().then(function (res) {
      var dot = document.getElementById("waStatusDot");
      var text = document.getElementById("waStatusText");
      var desc = document.getElementById("waStatusDesc");
      if (res.connected) {
        dot.className = "dot dot--success";
        text.textContent = "WhatsApp Connected";
        desc.textContent = "Connected and ready to automate.";
        if (settingsPollTimer) { clearTimeout(settingsPollTimer); settingsPollTimer = null; }
      } else {
        dot.className = "dot dot--error";
        text.textContent = "WhatsApp Disconnected";
        desc.textContent = res.status || "Connect your WhatsApp account to this computer to continue.";
        if (res.status && res.status.includes("browser window")) {
          if (!settingsPollTimer) settingsPollTimer = setInterval(renderWaStatus, 3000);
        } else {
          if (settingsPollTimer) { clearTimeout(settingsPollTimer); settingsPollTimer = null; }
        }
      }
      updateToggleState(res.connected);
    });
  }

  function init() {
    applyTheme(Store.state.theme);

    if (toggle) {
      toggle.addEventListener("change", function () {
        var next = toggle.checked ? "dark" : "light";
        Store.api.setTheme(next).then(applyTheme);
        UI.toast(next === "dark" ? "Dark theme enabled." : "Light theme enabled.", "info");
      });
    }

    var toggleBtn = document.getElementById("toggleConnectionBtn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        var isConnected = document.getElementById("waStatusDot").classList.contains("dot--success");
        UI.setLoading(toggleBtn, true);

        if (isConnected) {
          Store.api.disconnectWhatsApp().then(function () {
            UI.setLoading(toggleBtn, false);
            renderWaStatus();
            UI.toast("WhatsApp disconnected.", "info");
          });
        } else {
          Store.api.connectWhatsApp().then(function () {
            UI.setLoading(toggleBtn, false);
            renderWaStatus();
            UI.toast("Initializing connection...", "info");
            setTimeout(function () { window.location.href = "whatsapp.html"; }, 1500);
          }).catch(function () {
            UI.setLoading(toggleBtn, false);
            UI.toast("Could not initialize connection.", "error");
          });
        }
      });
    }

    var resetBtn = document.getElementById("resetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        UI.dialog({
          title: "Reset demo data?",
          body: "<p>All your automations and settings will return to the sample data.</p>",
          actions: [
            { label: "Cancel", value: "cancel", kind: "secondary" },
            { label: "Reset", value: "reset", kind: "danger" }
          ]
        }).then(function (choice) {
          if (choice !== "reset") return;
          Store.api.resetDemo().then(function () {
            renderWaStatus();
            applyTheme(Store.state.theme);
            UI.toast("Demo data reset.", "success");
          });
        });
      });
    }

    renderWaStatus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
