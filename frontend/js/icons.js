/* ============================================================
   AUTOMATION HB — Shared inline SVG icon sprite
   Single consistent stroke-based icon set, injected once.
   Usage: <svg class="icon" aria-hidden="true"><use href="#i-home"/></svg>
   ============================================================ */
(function () {
  var SPRITE_ID = "wts-icons";

  function icons() {
    return [
      ["i-logo", '<image href="img/logo.png" x="0" y="0" width="24" height="24" preserveAspectRatio="xMidYMid meet"/>'],
      ["i-home", '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9.5Z"/>'],
      ["i-chat", '<path d="M12 4C7 4 3 7.4 3 11.6c0 2.2 1.1 4.2 2.9 5.6L5 21l3.9-1.8c1 .3 2 .4 3.1.4 5 0 9-3.4 9-7.6S17 4 12 4Z"/><path d="M8.5 11.2h.01M12 11.2h.01M15.5 11.2h.01" stroke-width="2.4"/>'],
      ["i-mail", '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 5.5L20 7"/>'],
      ["i-settings", '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" transform="scale(.82) translate(2.2 2.2)"/>'],
      ["i-plus", '<path d="M12 5v14M5 12h14"/>'],
      ["i-upload", '<path d="M12 16V4m0 0 4.5 4.5M12 4 7.5 8.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'],
      ["i-check", '<path d="m5 12.5 4.5 4.5L19 7.5"/>'],
      ["i-check-circle", '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>'],
      ["i-alert", '<path d="M12 3.5 21 20H3L12 3.5Z"/><path d="M12 10v4.5M12 17.2v.01" stroke-width="2.2"/>'],
      ["i-info", '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.01" stroke-width="2"/>'],
      ["i-x", '<path d="M6 6l12 12M18 6 6 18"/>'],
      ["i-chevron-down", '<path d="m6 9 6 6 6-6"/>'],
      ["i-chevron-right", '<path d="m9 6 6 6-6 6"/>'],
      ["i-arrow-left", '<path d="M19 12H5m0 0 6-6m-6 6 6 6"/>'],
      ["i-arrow-right", '<path d="M5 12h14m0 0-6-6m6 6-6 6"/>'],
      ["i-pause", '<path d="M9.5 5v14M14.5 5v14" stroke-width="2.4"/>'],
      ["i-play", '<path d="m9 5.5 10 6.5-10 6.5v-13Z"/>'],
      ["i-stop", '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>'],
      ["i-refresh", '<path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4"/>'],
      ["i-file", '<path d="M6 3.5h8L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13.5 3.5v5h5"/>'],
      ["i-file-check", '<path d="M6 3.5h8L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13.5 3.5v5h5"/><path d="m9 14.5 2 2 3.5-4"/>'],
      ["i-clock", '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'],
      ["i-eye", '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'],
      ["i-sparkles", '<path d="M12 3v0c.5 3.2 1.8 4.5 5 5v0c-3.2.5-4.5 1.8-5 5v0c-.5-3.2-1.8-4.5-5-5v0c3.2-.5 4.5-1.8 5-5Z"/><path d="M19 14v0c.3 1.9 1.1 2.7 3 3v0c-1.9.3-2.7 1.1-3 3v0c-.3-1.9-1.1-2.7-3-3v0c1.9-.3 2.7-1.1 3-3Z" transform="translate(-1 -1.5)"/>'],
      ["i-copy", '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5.5 15.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v1"/>'],
      ["i-whatsapp", '<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5Z"/><path d="M9 8.6c0 3.8 3.4 6.9 6.9 6.9l1.1-1.7-2.2-1.1-1 .7a5.2 5.2 0 0 1-2.6-2.6l.7-1-1.1-2.2L9 8.6Z" fill="currentColor" stroke="none" opacity=".92"/>'],
      ["i-trash", '<path d="M4.5 6.5h15M9.5 6V4.8A1 1 0 0 1 10.5 4h3a1 1 0 0 1 1 1V6m3.5 0-.8 13a1.8 1.8 0 0 1-1.8 1.7H8.6A1.8 1.8 0 0 1 6.8 19L6 6"/><path d="M10 11v5M14 11v5"/>'],
      ["i-moon", '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z"/>'],
      ["i-sun", '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>'],
      ["i-link", '<path d="M9.5 14.5 14.5 9.5M7.6 16.4l-1.2 1.2a4 4 0 0 1-5.7-5.7L5 7.7a4 4 0 0 1 5.7 0M16.4 7.6l1.2-1.2a4 4 0 0 1 5.7 5.7L19 16.3a4 4 0 0 1-5.7 0" transform="scale(.82) translate(2.6 2.6)"/>'],
      ["i-chevrons-left", '<path d="m11 7-5 5 5 5M18 7l-5 5 5 5"/>'],
      ["i-menu", '<path d="M4 7h16M4 12h16M4 17h16"/>'],
      ["i-send", '<path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z"/>'],
      ["i-plug", '<path d="M12 4v6M8.5 6.5h7V12a3.5 3.5 0 0 1-7 0V6.5ZM9.5 16v4M14.5 16v4"/>']
    ].map(function (i) {
      return '<symbol id="' + i[0] + '" viewBox="0 0 24 24">' + i[1] + "</symbol>";
    }).join("");
  }

  function inject() {
    if (document.getElementById(SPRITE_ID)) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = SPRITE_ID;
    svg.style.display = "none";
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = icons();
    document.body.insertBefore(svg, document.body.firstChild);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inject);
  } else {
    inject();
  }
})();
