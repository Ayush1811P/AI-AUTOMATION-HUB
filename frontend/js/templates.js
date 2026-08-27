/* ============================================================
   AUTOMATION HB — Message templates
   Renders template chips and applies a template to the editor.
   ============================================================ */
(function (global) {
  "use strict";

  var Templates = {
    renderChips: function (container, templates, activeId, onChange) {
      var html = templates.map(function (t) {
        var active = t.id === activeId;
        return (
          '<button type="button" class="chip" data-tpl-id="' + t.id + '" aria-pressed="' + active + '">' +
            '<svg class="icon chip__check" aria-hidden="true"><use href="#i-check"/></svg>' +
            "<span>" + UI.escapeHtml(t.name) + "</span>" +
          "</button>"
        );
      }).join("") +
      '<button type="button" class="chip chip--new" data-new-tpl aria-label="Create new template">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span>New Template</span>' +
      "</button>";

      container.innerHTML = html;

      UI.qsa(".chip[data-tpl-id]", container).forEach(function (chip) {
        chip.addEventListener("click", function () {
          var id = chip.getAttribute("data-tpl-id");
          var tpl = templates.find(function (t) { return t.id === id; });
          if (tpl && onChange) onChange(tpl, false);
        });
      });

      var newBtn = UI.qs("[data-new-tpl]", container);
      if (newBtn) {
        newBtn.addEventListener("click", function () {
          if (onChange) onChange(null, true);
        });
      }
    }
  };

  global.Templates = Templates;
})(window);
