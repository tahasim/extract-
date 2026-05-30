(function () {
  "use strict";

  // --- Injected: scrape page for emails & phones ---
  function scrapePage() {
    var emails = [];
    var phones = [];
    var seenEmail = {};
    var seenPhone = {};

    function addEmail(s) {
      if (typeof s !== "string") return;
      s = s.trim().toLowerCase();
      if (!s || seenEmail[s]) return;
      if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(s)) {
        seenEmail[s] = true;
        emails.push(s);
      }
    }
    function addPhone(s) {
      if (s && !seenPhone[s]) {
        seenPhone[s] = true;
        phones.push(s);
      }
    }

    var emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}/g;
    var phoneRegex = /(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}[-.\s]?\d{2,4}[-.\s]?\d{2,9}|\d{10,}/g;

    function runEmailRegex(text) {
      if (!text) return;
      var str = String(text);
      var m;
      while ((m = emailRegex.exec(str)) !== null) addEmail(m[0]);
      emailRegex.lastIndex = 0;
    }

    function runPhoneRegex(text) {
      if (!text) return;
      var str = String(text);
      var m;
      while ((m = phoneRegex.exec(str)) !== null) {
        var p = m[0].replace(/\s+/g, " ").trim();
        if (p.replace(/\D/g, "").length >= 10) addPhone(p);
      }
      phoneRegex.lastIndex = 0;
    }

    function deobfuscateEmailText(text) {
      if (!text) return "";
      return String(text)
        .replace(/\s*\[\s*at\s*\]\s*/gi, "@")
        .replace(/\s*\(\s*at\s*\)\s*/gi, "@")
        .replace(/\s*@\s*/g, "@")
        .replace(/\s*\[\s*dot\s*\]\s*/gi, ".")
        .replace(/\s*\(\s*dot\s*\)\s*/gi, ".")
        .replace(/\s*\.\s*/g, ".");
    }

    var body = document.body;
    var root = document.documentElement;

    if (body) {
      var text = body.innerText || body.textContent || "";
      runEmailRegex(text);
      runPhoneRegex(text);
      runEmailRegex(deobfuscateEmailText(text));
    }

    if (root && root.innerHTML) {
      var raw = root.innerHTML
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
      runEmailRegex(raw);
    }

    var mailtoLinks = document.querySelectorAll('a[href*="mailto:"], a[href*="@"]');
    for (var i = 0; i < mailtoLinks.length; i++) {
      var href = (mailtoLinks[i].getAttribute("href") || "").trim();
      var addr = href.replace(/^mailto:/i, "").split(/[?,&]/)[0].trim();
      if (addr) runEmailRegex(addr);
    }

    var attrSelectors = [
      "[data-email]", "[data-contact]", "[data-e-mail]", "[data-mail]",
      "[data-contact-email]", "[data-email-address]",
      "input[type=email]", "input[name*=\'email\']", "input[id*=\'email\']"
    ];
    var attrNames = ["data-email", "data-contact", "data-e-mail", "data-mail", "data-contact-email", "data-email-address", "title", "placeholder", "value"];
    for (var a = 0; a < attrSelectors.length; a++) {
      try {
        var elms = document.querySelectorAll(attrSelectors[a]);
        for (var e = 0; e < elms.length; e++) {
          for (var n = 0; n < attrNames.length; n++) {
            var val = elms[e].getAttribute(attrNames[n]);
            if (val) runEmailRegex(val);
          }
        }
      } catch (err) {}
    }

    var allWithTitle = document.querySelectorAll("[title*=\"@\"]");
    for (var t = 0; t < allWithTitle.length; t++) {
      var titleVal = allWithTitle[t].getAttribute("title");
      if (titleVal) runEmailRegex(titleVal);
    }

    var metas = document.querySelectorAll("meta[name*=\"email\" i], meta[property*=\"email\" i], meta[itemprop*=\"email\" i]");
    for (var mi = 0; mi < metas.length; mi++) {
      var content = metas[mi].getAttribute("content");
      if (content) runEmailRegex(content);
    }

    var jsonScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var ji = 0; ji < jsonScripts.length; ji++) {
      try {
        var json = JSON.parse(jsonScripts[ji].textContent || "{}");
        function findEmailsInObj(obj) {
          if (!obj) return;
          if (typeof obj === "string" && obj.indexOf("@") !== -1) runEmailRegex(obj);
          else if (Array.isArray(obj)) for (var k = 0; k < obj.length; k++) findEmailsInObj(obj[k]);
          else if (typeof obj === "object") {
            if (obj.email) runEmailRegex(obj.email);
            for (var key in obj) findEmailsInObj(obj[key]);
          }
        }
        findEmailsInObj(json);
      } catch (err) {}
    }

    var telLinks = document.querySelectorAll('a[href^="tel:"]');
    for (var j = 0; j < telLinks.length; j++) {
      var telHref = telLinks[j].getAttribute("href") || "";
      var num = telHref.replace(/^tel:/i, "").replace(/\s+/g, " ").trim();
      if (num && num.replace(/\D/g, "").length >= 10) addPhone(num);
    }

    var links = [];
    var seenLink = {};
    var socialPatterns = [
      { pattern: /linkedin\.com\/in\//i, type: "linkedin" },
      { pattern: /twitter\.com\/|x\.com\//i, type: "twitter" },
      { pattern: /facebook\.com\//i, type: "facebook" },
      { pattern: /instagram\.com\//i, type: "instagram" },
      { pattern: /youtube\.com\//i, type: "youtube" },
      { pattern: /tiktok\.com\//i, type: "tiktok" },
      { pattern: /github\.com\//i, type: "github" }
    ];
    var allLinks = document.querySelectorAll("a[href^=\"http://\"], a[href^=\"https://\"]");
    for (var k = 0; k < allLinks.length; k++) {
      var href = (allLinks[k].href || "").trim();
      if (!href || seenLink[href]) continue;
      var type = "website";
      for (var sp = 0; sp < socialPatterns.length; sp++) {
        if (socialPatterns[sp].pattern.test(href)) {
          type = socialPatterns[sp].type;
          break;
        }
      }
      seenLink[href] = true;
      links.push({ url: href, type: type });
    }

    return { emails: emails, phones: phones, links: links };
  }

  // --- Injected: collect image URLs from page ---
  function collectPageImages() {
    var seen = {};
    var list = [];
    var imgs = document.querySelectorAll("img[src]");
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var src = (img.src || "").trim();
      if (!src || seen[src]) continue;
      var dataUri = src.indexOf("data:") === 0;
      if (dataUri && src.length > 100000) continue;
      seen[src] = true;
      var width = img.naturalWidth || img.width || 0;
      var height = img.naturalHeight || img.height || 0;
      list.push({
        src: src,
        alt: (img.alt || "").trim().slice(0, 80),
        width: width,
        height: height
      });
    }
    var sources = document.querySelectorAll("picture source[srcset], source[srcset]");
    for (var s = 0; s < sources.length; s++) {
      var srcset = sources[s].getAttribute("srcset");
      if (!srcset) continue;
      var parts = srcset.split(",");
      for (var p = 0; p < parts.length; p++) {
        var pair = parts[p].trim().split(/\s+/);
        var url = pair[0];
        if (url && !seen[url]) {
          seen[url] = true;
          list.push({ src: url, alt: "", width: 0, height: 0 });
        }
      }
    }
    return list;
  }

  // --- DOM refs ---
  var emailListEl = document.getElementById("emailList");
  var phoneListEl = document.getElementById("phoneList");
  var linkListEl = document.getElementById("linkList");
  var statusEl = document.getElementById("status");
  var scrapeBtn = document.getElementById("scrapeBtn");
  var scrapeAllTabsBtn = document.getElementById("scrapeAllTabsBtn");
  var exportCsvBtn = document.getElementById("exportCsv");
  var exportJsonBtn = document.getElementById("exportJson");
  var copyEmailsBtn = document.getElementById("copyEmailsBtn");
  var copyPhonesBtn = document.getElementById("copyPhonesBtn");
  var copyLinksBtn = document.getElementById("copyLinksBtn");
  var highlightBtn = document.getElementById("highlightBtn");
  var clearHighlightBtn = document.getElementById("clearHighlightBtn");
  var filterEmailDomainsEl = document.getElementById("filterEmailDomains");
  var filterPhonePrefixesEl = document.getElementById("filterPhonePrefixes");
  var findImagesBtn = document.getElementById("findImagesBtn");
  var imageListEl = document.getElementById("imageList");
  var imagesStatusEl = document.getElementById("imagesStatus");
  var imageCountBadge = document.getElementById("imageCount");
  var downloadAllImagesBtn = document.getElementById("downloadAllImagesBtn");
  var imagesBulkRow = document.getElementById("imagesBulkRow");
  var panelImages = document.getElementById("panel-images");
  var imageMinSizeEl = document.getElementById("imageMinSize");

  var lastResult = { emails: [], phones: [], links: [] };
  var lastImages = [];
  var lastImagesRaw = [];

  function getApi() {
    return typeof chrome !== "undefined" ? chrome : typeof browser !== "undefined" ? browser : null;
  }

  function setStatus(msg, isError) {
    statusEl.textContent = msg;
    statusEl.className = "status" + (isError ? " error" : "");
  }

  function setImagesStatus(msg, isError) {
    imagesStatusEl.textContent = msg;
    imagesStatusEl.className = "status" + (isError ? " error" : "");
  }

  function getFilteredResult() {
    var domains = [];
    var prefixes = [];
    if (filterEmailDomainsEl && filterEmailDomainsEl.value) {
      domains = filterEmailDomainsEl.value.split(/\n/).map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    }
    if (filterPhonePrefixesEl && filterPhonePrefixesEl.value) {
      prefixes = filterPhonePrefixesEl.value.split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    var emails = (lastResult.emails || []).filter(function (e) {
      if (domains.length === 0) return true;
      var lower = e.toLowerCase();
      for (var i = 0; i < domains.length; i++) {
        var d = domains[i];
        if (d.charAt(0) === "@") { if (lower.indexOf(d) !== -1) return false; } else { if (lower.indexOf("@" + d) !== -1 || lower.endsWith(d)) return false; }
      }
      return true;
    });
    var phones = (lastResult.phones || []).filter(function (p) {
      if (prefixes.length === 0) return true;
      for (var j = 0; j < prefixes.length; j++) {
        if (p.indexOf(prefixes[j]) === 0) return false;
      }
      return true;
    });
    return { emails: emails, phones: phones, links: lastResult.links || [] };
  }

  function renderListsFromData(data) {
    emailListEl.innerHTML = "";
    (data.emails || []).forEach(function (e) {
      var div = document.createElement("div");
      div.className = "item";
      div.textContent = e;
      emailListEl.appendChild(div);
    });
    phoneListEl.innerHTML = "";
    (data.phones || []).forEach(function (p) {
      var div = document.createElement("div");
      div.className = "item";
      div.textContent = p;
      phoneListEl.appendChild(div);
    });
    linkListEl.innerHTML = "";
    (data.links || []).forEach(function (l) {
      var div = document.createElement("div");
      div.className = "item";
      var label = (l.type && l.type !== "website") ? l.type + ": " : "";
      div.textContent = label + (l.url || l);
      div.title = l.url || l;
      linkListEl.appendChild(div);
    });
  }

  function renderLists(data) {
    lastResult = {
      emails: data.emails || [],
      phones: data.phones || [],
      links: data.links || []
    };
    renderListsFromData(getFilteredResult());
  }

  function applyFilters() {
    renderListsFromData(getFilteredResult());
  }

  function download(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function extensionDownload(url, filename) {
    var api = getApi();
    if (api && api.downloads && api.downloads.download) {
      api.downloads.download({ url: url, filename: filename, saveAs: false });
    } else {
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.target = "_blank";
      a.click();
    }
  }

  function filenameFromUrl(url, index) {
    try {
      var path = url.split("?")[0].split("/").pop() || "";
      var ext = path.split(".").pop();
      if (/^[a-z0-9]{2,5}$/i.test(ext)) return "image-" + (index + 1) + "." + ext;
      return "image-" + (index + 1) + ".png";
    } catch (e) {
      return "image-" + (index + 1) + ".png";
    }
  }

  function getFilteredImages() {
    var minSize = imageMinSizeEl ? parseInt(imageMinSizeEl.value, 10) : 0;
    if (!minSize) return lastImagesRaw.slice();
    return lastImagesRaw.filter(function (img) {
      var w = img.width || 0;
      var h = img.height || 0;
      if (w === 0 && h === 0) return true;
      return w >= minSize || h >= minSize;
    });
  }

  function renderImageList(images) {
    lastImagesRaw = images || [];
    var filtered = getFilteredImages();
    lastImages = filtered;
    imageListEl.innerHTML = "";
    if (lastImages.length === 0) {
      panelImages.classList.add("images-empty");
      imageCountBadge.style.display = "none";
      if (imagesBulkRow) imagesBulkRow.style.display = "none";
      return;
    }
    panelImages.classList.remove("images-empty");
    imageCountBadge.textContent = lastImages.length;
    imageCountBadge.style.display = "inline-block";
    if (imagesBulkRow) imagesBulkRow.style.display = "flex";

    lastImages.forEach(function (img, idx) {
      var row = document.createElement("div");
      row.className = "image-row";

      var thumbWrap = document.createElement("div");
      thumbWrap.className = "image-row-thumb";
      var thumb = document.createElement("img");
      thumb.src = img.src;
      thumb.alt = img.alt || "Image " + (idx + 1);
      thumb.loading = "lazy";
      thumb.onerror = function () {
        var pl = document.createElement("div");
        pl.className = "placeholder";
        pl.textContent = "🖼";
        thumbWrap.innerHTML = "";
        thumbWrap.appendChild(pl);
      };
      thumbWrap.appendChild(thumb);

      var label = document.createElement("div");
      label.className = "image-row-label";
      label.title = img.src;
      label.textContent = filenameFromUrl(img.src, idx);

      var actions = document.createElement("div");
      actions.className = "image-row-actions";
      var dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "image-row-dl";
      dlBtn.textContent = "Download";
      dlBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        extensionDownload(img.src, filenameFromUrl(img.src, idx));
        setImagesStatus("Downloading…");
        setTimeout(function () { setImagesStatus(""); }, 1500);
      });
      var openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "image-row-open";
      openBtn.textContent = "Open";
      openBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var api = getApi();
        if (api && api.tabs && api.tabs.create) api.tabs.create({ url: img.src });
      });
      actions.appendChild(dlBtn);
      actions.appendChild(openBtn);

      row.appendChild(thumbWrap);
      row.appendChild(label);
      row.appendChild(actions);
      imageListEl.appendChild(row);
    });
  }

  if (imageMinSizeEl) imageMinSizeEl.addEventListener("change", function () { renderImageList(lastImagesRaw); });

  if (filterEmailDomainsEl) filterEmailDomainsEl.addEventListener("input", applyFilters);
  if (filterPhonePrefixesEl) filterPhonePrefixesEl.addEventListener("input", applyFilters);

  // --- Tab switching ---
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var id = tab.getAttribute("data-tab");
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.remove("active"); });
      tab.classList.add("active");
      var panel = document.getElementById("panel-" + id);
      if (panel) panel.classList.add("active");
    });
  });

  // --- Scrape this page ---
  scrapeBtn.addEventListener("click", function () {
    setStatus("Scraping…");
    var api = getApi();
    if (!api || !api.tabs || !api.scripting) {
      setStatus("Extension API not available.", true);
      return;
    }
    api.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || !tabs[0]) {
        setStatus("No active tab found.", true);
        return;
      }
      var tabId = tabs[0].id;
      api.scripting.executeScript({
        target: { tabId: tabId },
        func: scrapePage
      }, function (results) {
        if (api.runtime.lastError) {
          setStatus("Cannot scrape: " + api.runtime.lastError.message, true);
          return;
        }
        if (results && results[0] && results[0].result) {
          renderLists(results[0].result);
          var r = results[0].result;
          var e = (r.emails || []).length;
          var p = (r.phones || []).length;
          var L = (r.links || []).length;
          setStatus("Found " + e + " email(s), " + p + " phone(s), " + L + " link(s).");
        } else {
          setStatus("No results returned.");
          renderLists({ emails: [], phones: [], links: [] });
        }
      });
    });
  });

  // --- Scrape all tabs ---
  scrapeAllTabsBtn.addEventListener("click", function () {
    setStatus("Scraping all tabs…");
    var api = getApi();
    if (!api || !api.tabs || !api.scripting) {
      setStatus("Extension API not available.", true);
      return;
    }
    api.tabs.query({ currentWindow: true }, function (tabs) {
      if (!tabs || tabs.length === 0) {
        setStatus("No tabs in this window.", true);
        return;
      }
      var scrapeable = tabs.filter(function (tab) {
        var u = (tab.url || "").toLowerCase();
        return u.indexOf("http://") === 0 || u.indexOf("https://") === 0;
      });
      if (scrapeable.length === 0) {
        setStatus("No scrapeable tabs in this window.", true);
        renderLists({ emails: [], phones: [] });
        return;
      }
      var completed = 0;
      var failed = 0;
      var allEmails = [];
      var allPhones = [];
      var allLinks = [];
      var pending = scrapeable.length;
      function maybeDone() {
        if (--pending !== 0) return;
        var seenE = {};
        var seenP = {};
        var seenL = {};
        var emails = allEmails.filter(function (e) {
          if (seenE[e]) return false;
          seenE[e] = true;
          return true;
        });
        var phones = allPhones.filter(function (p) {
          if (seenP[p]) return false;
          seenP[p] = true;
          return true;
        });
        var links = allLinks.filter(function (l) {
          var u = l.url || l;
          if (seenL[u]) return false;
          seenL[u] = true;
          return true;
        });
        renderLists({ emails: emails, phones: phones, links: links });
        var statusMsg = "Scraped " + completed + " tab(s)";
        if (failed > 0) statusMsg += ", " + failed + " failed";
        statusMsg += "; found " + emails.length + " email(s), " + phones.length + " phone(s), " + links.length + " link(s).";
        setStatus(statusMsg);
      }
      scrapeable.forEach(function (tab) {
        api.scripting.executeScript({
          target: { tabId: tab.id },
          func: scrapePage
        }, function (results) {
          if (api.runtime.lastError) {
            failed += 1;
          } else if (results && results[0] && results[0].result) {
            completed += 1;
            var r = results[0].result;
            if (r.emails) allEmails = allEmails.concat(r.emails);
            if (r.phones) allPhones = allPhones.concat(r.phones);
            if (r.links) allLinks = allLinks.concat(r.links);
          } else {
            completed += 1;
          }
          maybeDone();
        });
      });
    });
  });

  // --- Find images on page ---
  findImagesBtn.addEventListener("click", function () {
    setImagesStatus("Finding images…");
    var api = getApi();
    if (!api || !api.tabs || !api.scripting) {
      setImagesStatus("Extension API not available.", true);
      return;
    }
    api.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || !tabs[0]) {
        setImagesStatus("No active tab found.", true);
        return;
      }
      api.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: collectPageImages
      }, function (results) {
        if (api.runtime.lastError) {
          setImagesStatus("Cannot access page: " + api.runtime.lastError.message, true);
          renderImageList([]);
          return;
        }
        var list = (results && results[0] && results[0].result) ? results[0].result : [];
        renderImageList(list);
        setImagesStatus(list.length === 0 ? "No images found on this page." : "Found " + list.length + " image(s).");
      });
    });
  });

  // --- Download all images ---
  downloadAllImagesBtn.addEventListener("click", function () {
    if (lastImages.length === 0) return;
    setImagesStatus("Downloading " + lastImages.length + " image(s)…");
    var api = getApi();
    lastImages.forEach(function (img, idx) {
      var name = filenameFromUrl(img.src, idx);
      if (api && api.downloads && api.downloads.download) {
        api.downloads.download({ url: img.src, filename: name, saveAs: false });
      } else {
        var a = document.createElement("a");
        a.href = img.src;
        a.download = name;
        a.target = "_blank";
        a.click();
      }
    });
    setTimeout(function () {
      setImagesStatus("Downloads started. Check your Downloads folder.");
    }, 300);
  });

  function copyToClipboard(text, successMsg) {
    if (!text || !text.trim()) {
      setStatus("Nothing to copy.", true);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        setStatus(successMsg);
        setTimeout(function () { setStatus(""); }, 2000);
      }).catch(function () {
        setStatus("Copy failed.", true);
      });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        setStatus(successMsg);
        setTimeout(function () { setStatus(""); }, 2000);
      } catch (e) {
        setStatus("Copy failed.", true);
      }
      document.body.removeChild(ta);
    }
  }

  copyEmailsBtn.addEventListener("click", function () {
    var text = (getFilteredResult().emails || []).join("\n");
    copyToClipboard(text, "Emails copied to clipboard.");
  });

  copyPhonesBtn.addEventListener("click", function () {
    var text = (getFilteredResult().phones || []).join("\n");
    copyToClipboard(text, "Phones copied to clipboard.");
  });

  copyLinksBtn.addEventListener("click", function () {
    var urls = (getFilteredResult().links || []).map(function (l) { return l.url || l; });
    var text = urls.join("\n");
    copyToClipboard(text, "Links copied to clipboard.");
  });

  function sendToTab(msg, cb) {
    var api = getApi();
    if (!api || !api.tabs) { if (cb) cb(false); return; }
    api.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (!tabs || !tabs[0]) { if (cb) cb(false); return; }
      api.tabs.sendMessage(tabs[0].id, msg, function (response) {
        if (cb) cb(api.runtime.lastError ? false : true);
      });
    });
  }

  highlightBtn.addEventListener("click", function () {
    var filtered = getFilteredResult();
    sendToTab({
      action: "highlight",
      emails: filtered.emails || [],
      phones: filtered.phones || []
    }, function (ok) {
      setStatus(ok ? "Highlights applied." : "Open a webpage and scrape first, then highlight.");
      setTimeout(function () { setStatus(""); }, 2000);
    });
  });

  clearHighlightBtn.addEventListener("click", function () {
    sendToTab({ action: "clearHighlights" }, function (ok) {
      setStatus(ok ? "Highlights cleared." : "No tab or extension cannot access page.");
      setTimeout(function () { setStatus(""); }, 2000);
    });
  });

  // --- Export CSV / JSON ---
  exportCsvBtn.addEventListener("click", function () {
    var filtered = getFilteredResult();
    var emails = filtered.emails;
    var phones = filtered.phones;
    var links = filtered.links || [];
    var linkUrls = (links || []).map(function (l) { return l.url || l; });
    var rows = [];
    rows.push("email,phone,links");
    var maxLen = Math.max(emails.length, phones.length, linkUrls.length, 1);
    for (var i = 0; i < maxLen; i++) {
      var linkCell = (linkUrls[i] || "").replace(/"/g, '""');
      if (linkCell.indexOf(",") !== -1 || linkCell.indexOf("\n") !== -1) linkCell = "\"" + linkCell + "\"";
      rows.push((emails[i] || "") + "," + (phones[i] || "") + "," + linkCell);
    }
    var csv = rows.join("\r\n");
    download("scraped.csv", new Blob([csv], { type: "text/csv;charset=utf-8" }));
  });

  exportJsonBtn.addEventListener("click", function () {
    var filtered = getFilteredResult();
    var json = JSON.stringify({
      emails: filtered.emails,
      phones: filtered.phones,
      links: (filtered.links || []).map(function (l) { return l.url || l; })
    }, null, 2);
    download("scraped.json", new Blob([json], { type: "application/json" }));
  });
})();
