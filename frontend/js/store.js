/* ============================================================
   AUTOMATION HB — Local state + API facade
   ============================================================ */
(function (global) {
  "use strict";

  var KEY = "wts_state_v1";

  /* ---- Safe storage for UI state (theme, sidebar) ---- */
  var mem = null;
  var storage = {
    get: function () {
      try {
        if (mem !== null) return mem;
        var raw = global.localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return mem;
      }
    },
    set: function (val) {
      mem = val;
      try {
        global.localStorage.setItem(KEY, JSON.stringify(val));
      } catch (e) {
        /* in-memory only */
      }
    }
  };

  function defaults() {
    return {
      theme: "light",
      sidebarCollapsed: false,
      templates: []
    };
  }

  function loadState() {
    var s = storage.get();
    if (!s) {
      s = defaults();
      storage.set(s);
    }
    var d = defaults();
    for (var k in d) if (!(k in s)) s[k] = d[k];

    // Hydrate templates from backend on load
    fetch('/api/templates').then(res => res.json()).then(data => {
      s.templates = data;
      storage.set(s);
    }).catch(e => console.error("Failed to load templates", e));

    return s;
  }

  var state = loadState();

  function save() {
    storage.set(state);
    global.dispatchEvent(new CustomEvent("wts:state", { detail: state }));
  }

  /* ---- Number formatting helpers ---- */
  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    } catch (e) {
      return String(ts);
    }
  }

  function formatTime(ts) {
    try {
      return new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    } catch (e) {
      return "";
    }
  }

  /* ============================================================
     API FACADE
     ============================================================ */
  var api = {
    /* ---------- WhatsApp connection ---------- */
    getWhatsAppStatus: function () {
      return fetch('/api/status').then(res => res.json());
    },

    connectWhatsApp: function () {
      return fetch('/api/connect', { method: 'POST' }).then(res => res.json());
    },

    disconnectWhatsApp: function () {
      return fetch('/api/disconnect', { method: 'POST' }).then(res => res.json());
    },

    /* ---------- Templates ---------- */
    listTemplates: function () {
      return fetch('/api/templates').then(res => res.json());
    },

    saveTemplate: function (name, body) {
      return fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, body: body })
      }).then(res => res.json()).then(data => {
        state.templates.unshift(data);
        save();
        return data;
      });
    },

    validateContacts: function (rows) {
      return Promise.resolve(validateRows(rows));
    },

    /* ---------- Automations ---------- */
    listAutomations: function () {
      return fetch('/api/automations').then(res => res.json());
    },

    clearAutomations: function () {
      return fetch('/api/automations/clear', { method: 'POST' }).then(res => res.json());
    },

    getAutomation: function (id) {
      return fetch('/api/automations/' + id).then(res => res.json());
    },

    createAutomation: function (payload) {
      return fetch('/api/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(res => res.json());
    },

    tickAutomation: function (id) {
      // Just fetch the latest state from backend
      return fetch('/api/automations/' + id).then(res => res.json());
    },

    pauseAutomation: function (id) {
      return fetch('/api/automations/' + id + '/pause', { method: 'POST' }).then(res => res.json());
    },

    resumeAutomation: function (id) {
      return fetch('/api/automations/' + id + '/resume', { method: 'POST' }).then(res => res.json());
    },

    stopAutomation: function (id) {
      return fetch('/api/automations/' + id + '/stop', { method: 'POST' }).then(res => res.json());
    },

    /* ---------- Contact log ---------- */
    getContactLog: function (id) {
      return fetch('/api/automations/' + id + '/logs').then(res => res.json());
    },

    /* ---------- Email Automation API ---------- */
    getEmailSettings: function () {
      return fetch('/api/email-settings').then(res => res.json());
    },

    saveEmailSettings: function (payload) {
      return fetch('/api/email-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(res => res.json());
    },

    createEmailAutomation: function (payload) {
      return fetch('/api/email-automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(res => res.json());
    },

    getEmailAutomation: function (id) {
      return fetch('/api/email-automations/' + id).then(res => res.json());
    },

    stopEmailAutomation: function (id) {
      return fetch('/api/email-automations/' + id + '/stop', { method: 'POST' }).then(res => res.json());
    },

    /* ---------- Settings ---------- */
    setTheme: function (theme) {
      state.theme = theme;
      save();
      return Promise.resolve(theme);
    },

    setSidebarCollapsed: function (collapsed) {
      state.sidebarCollapsed = collapsed;
      save();
      return Promise.resolve(collapsed);
    }
  };

  /* ============================================================
     Contact row validation
     ============================================================ */
  function validateRows(rows) {
    var ready = [];
    var problems = [];
    var seen = {};
    rows.forEach(function (row, i) {
      var line = i + 2; 
      var name = String(row.name || "").trim();
      var number = String(row.number || "").trim().replace(/[\s-]/g, "");
      var reason = null;

      if (!name) reason = "Missing name";
      else if (!number) reason = "Missing number";
      else if (!/^\+?\d{10,15}$/.test(number)) reason = "Invalid number";
      else seen[number] = true;

      if (reason) {
        problems.push({ row: line, reason: reason, name: name, number: number });
      } else {
        ready.push({ name: name, number: number });
      }
    });
    return { ready: ready, problems: problems };
  }

  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field); field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length && row.some(function (f) { return f.trim() !== ""; })) rows.push(row);
        row = [];
      } else field += c;
    }
    row.push(field);
    if (row.some(function (f) { return f.trim() !== ""; })) rows.push(row);
    return rows;
  }

  function csvToRows(text) {
    var raw = parseCSV(text);
    if (!raw.length) return [];
    var header = raw[0].map(function (h) { return h.trim().toLowerCase(); });
    var nameIdx = header.indexOf("name");
    var numIdx = header.indexOf("number");
    if (nameIdx === -1) nameIdx = header.findIndex(function (h) { return h.indexOf("name") !== -1; });
    if (numIdx === -1) numIdx = header.findIndex(function (h) { return h.indexOf("number") !== -1 || h.indexOf("phone") !== -1 || h.indexOf("mobile") !== -1; });
    var rowsOut = [];
    for (var i = 1; i < raw.length; i++) {
      var r = raw[i];
      if (nameIdx >= 0 && numIdx >= 0) {
        rowsOut.push({ name: (r[nameIdx] || "").trim(), number: (r[numIdx] || "").trim() });
      } else if (r.length >= 2) {
        rowsOut.push({ name: (r[0] || "").trim(), number: (r[1] || "").trim() });
      }
    }
    return rowsOut;
  }

  function csvToEmailRows(text) {
    var raw = parseCSV(text);
    if (!raw.length) return [];
    var header = raw[0].map(function (h) { return h.trim().toLowerCase(); });
    
    // Attempt to find company, hr_name, email (or fallbacks)
    var compIdx = header.indexOf("company");
    var nameIdx = header.indexOf("hr_name");
    var emailIdx = header.indexOf("email");
    
    if (nameIdx === -1) nameIdx = header.findIndex(function (h) { return h.indexOf("name") !== -1; });
    
    var rowsOut = [];
    for (var i = 1; i < raw.length; i++) {
      var r = raw[i];
      if (r.length >= 2) {
        var c = compIdx >= 0 ? r[compIdx] : "";
        var n = nameIdx >= 0 ? r[nameIdx] : r[0];
        var e = emailIdx >= 0 ? r[emailIdx] : r[1];
        rowsOut.push({ company: (c || "").trim(), name: (n || "").trim(), email: (e || "").trim() });
      }
    }
    return rowsOut;
  }

  global.Store = {
    get state() { return state; },
    api: api,
    formatDate: formatDate,
    formatTime: formatTime,
    csvToRows: csvToRows,
    csvToEmailRows: csvToEmailRows
  };
})(window);
