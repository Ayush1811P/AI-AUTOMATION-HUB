/* ============================================================
   AUTOMATION HB — Navigation
   Marks the active nav item (sidebar + bottom nav), applies
   theme, handles sidebar collapse (desktop) and WhatsApp
   status badge in nav.
   ============================================================ */
(function () {
  "use strict";

  var page = document.body.getAttribute("data-page") || "";

  function markActive() {
    var links = document.querySelectorAll(".sidebar .nav-item, .bottomnav__item");
    links.forEach(function (link) {
      var matches = link.getAttribute("data-nav") === page;
      if (matches) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }

  function init() {
    // Theme
    var s = Store.state;
    applyTheme(s.theme);

    // Sidebar collapse state (desktop only)
    if (s.sidebarCollapsed) {
      document.body.setAttribute("data-sidebar", "collapsed");
    }

    var collapseBtn = document.getElementById("sidebarCollapse");
    if (collapseBtn) {
      collapseBtn.addEventListener("click", function () {
        var collapsed = document.body.getAttribute("data-sidebar") === "collapsed";
        if (collapsed) document.body.removeAttribute("data-sidebar");
        else document.body.setAttribute("data-sidebar", "collapsed");
        Store.api.setSidebarCollapsed(!collapsed);
      });
    }

    markActive();

    // Update WhatsApp status dot in nav
    Store.api.getWhatsAppStatus().then(function (res) {
      var dots = document.querySelectorAll("[data-conn-dot]");
      dots.forEach(function (d) {
        d.classList.toggle("dot--success", !!res.connected);
        d.classList.toggle("dot--error", !res.connected);
      });
      var tags = document.querySelectorAll("[data-conn-tag]");
      tags.forEach(function (t) {
        t.textContent = res.connected ? "Active" : "Offline";
      });
    });

    // Update Email status in nav
    Store.api.getEmailSettings().then(function (res) {
      if (res && res.connected) {
        var emailNavs = document.querySelectorAll('a[data-nav="email"]');
        emailNavs.forEach(function(nav) {
          if (!nav.querySelector('.nav-tag')) {
            var tag = document.createElement('span');
            tag.className = 'nav-tag nav-tag--live';
            tag.innerHTML = '<span class="dot dot--success"></span>&nbsp;ACTIVE';
            nav.appendChild(tag);
          }
        });
      }
    });

    // Make logo click redirect to homepage
    var logoHeads = document.querySelectorAll(".sidebar__head, .topbar__title");
    logoHeads.forEach(function (head) {
      head.style.cursor = "pointer";
      head.addEventListener("click", function () {
        window.location.href = "index.html";
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
