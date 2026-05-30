(function () {
  "use strict";

  var HIGHLIGHT_CLASS = "scraper-pro-highlight";

  function ensureHighlightStyle() {
    if (document.getElementById("scraper-pro-highlight-style")) return;
    var style = document.createElement("style");
    style.id = "scraper-pro-highlight-style";
    style.textContent = "." + HIGHLIGHT_CLASS + " { background: rgba(255, 235, 59, 0.6); border-radius: 2px; }";
    (document.head || document.documentElement).appendChild(style);
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightInTextNode(node, strings) {
    var text = node.textContent;
    if (!text || strings.length === 0) return false;
    var sorted = strings.slice().sort(function (a, b) { return b.length - a.length; });
    var pattern = sorted.map(escapeRegex).join("|");
    var regex = new RegExp("(" + pattern + ")", "g");
    if (!regex.test(text)) return false;
    regex.lastIndex = 0;
    var frag = document.createDocumentFragment();
    var lastIndex = 0;
    var m;
    while ((m = regex.exec(text)) !== null) {
      frag.appendChild(document.createTextNode(text.slice(lastIndex, m.index)));
      var span = document.createElement("span");
      span.className = HIGHLIGHT_CLASS;
      span.textContent = m[0];
      frag.appendChild(span);
      lastIndex = m.index + m[0].length;
    }
    frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    node.parentNode.replaceChild(frag, node);
    return true;
  }

  function highlight(emails, phones) {
    ensureHighlightStyle();
    var toFind = (emails || []).concat(phones || []);
    toFind = toFind.filter(Boolean).filter(function (s) { return s.length > 0; });
    if (toFind.length === 0) return;

    var walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function (node) {
          if (node.parentNode && (node.parentNode.nodeName === "SCRIPT" || node.parentNode.nodeName === "STYLE")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    var textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(function (node) {
      highlightInTextNode(node, toFind);
    });
  }

  function clearHighlights() {
    var elms = document.querySelectorAll("." + HIGHLIGHT_CLASS);
    for (var i = 0; i < elms.length; i++) {
      var parent = elms[i].parentNode;
      if (parent) {
        while (elms[i].firstChild) parent.insertBefore(elms[i].firstChild, elms[i]);
        parent.removeChild(elms[i]);
      }
    }
  }

  var api = typeof chrome !== "undefined" ? chrome : typeof browser !== "undefined" ? browser : null;
  if (api && api.runtime && api.runtime.onMessage) {
    api.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
      if (msg.action === "highlight") {
        clearHighlights();
        highlight(msg.emails || [], msg.phones || []);
        sendResponse({ ok: true });
      } else if (msg.action === "clearHighlights") {
        clearHighlights();
        sendResponse({ ok: true });
      }
      return true;
    });
  }
})();
