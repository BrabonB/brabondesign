/* Ben Brabon — Portfolio. Small, dependency-free interactions. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header hairline once the page scrolls */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Light / dark theme switch (remembers the choice) */
  var root = document.documentElement;
  function setTheme(t) {
    if (t === "dark") root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-pressed", t === "dark");
      var l = b.querySelector("[data-theme-label]"); if (l) l.textContent = t === "dark" ? "Light" : "Dark";
      b.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "dark" ? "#1c1c1c" : "#ffffff");
  }
  setTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-theme-toggle]")) return;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("bb-theme-pref", next); } catch (e2) {}
  });

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  if (toggle) {
    function setMenu(open) {
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open);
      toggle.textContent = open ? "Close" : "Menu";
    }
    toggle.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    document.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  }

  /* Images fade in once loaded */
  function watchImg(img) {
    function done() { img.classList.add("is-loaded"); }
    if (img.complete && img.naturalWidth) done(); else img.addEventListener("load", done, { once: true });
  }
  document.querySelectorAll(".frame img").forEach(watchImg);

  /* Intro: the logo draws in, then recedes while the statement rises in word by word.
     The full sequence plays once per visit; afterwards the text comes straight in. */
  var mark = document.querySelector("[data-mark]");
  var played = false;
  try { played = sessionStorage.getItem("bb-intro") === "1"; } catch (e) {}
  var fullIntro = !!mark && !reduce && !played;
  var LOGO_MS = 1700;
  var wordDelay = fullIntro ? LOGO_MS + 150 : 0;
  document.querySelectorAll("[data-split]").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map(function (w) {
      var html = '<span class="w" aria-hidden="true"><span style="--d:' + wordDelay + 'ms">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>";
      wordDelay += 28;
      return html;
    }).join(" ");
    wordDelay += 120;
    el.classList.add("is-split");
  });
  var introLinks = document.querySelector("[data-intro-links]");
  if (introLinks) introLinks.style.setProperty("--d", (reduce ? 0 : wordDelay + 100) + "ms");
  /* Where the faded logo settles: centred behind the intro text */
  function placeMark() {
    var intro = mark && mark.parentElement, copy = intro && intro.querySelector(".intro-copy");
    if (!copy) return;
    var a = intro.getBoundingClientRect(), c = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    copy.querySelectorAll(".statement, .intro-links").forEach(function (el) {
      var r = el.getBoundingClientRect();
      c.left = Math.min(c.left, r.left); c.top = Math.min(c.top, r.top); c.right = Math.max(c.right, r.right); c.bottom = Math.max(c.bottom, r.bottom);
    });
    if (c.left === Infinity) return;
    c.width = c.right - c.left; c.height = c.bottom - c.top;
    mark.style.setProperty("--mark-x", Math.round((c.left + c.width / 2) - (a.left + a.width / 2)) + "px");
    mark.style.setProperty("--mark-y", Math.round((c.top + c.height / 2) - (a.top + a.height / 2)) + "px");
  }
  if (mark) {
    placeMark();
    window.addEventListener("resize", placeMark);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeMark);
  }
  if (mark && !fullIntro) mark.classList.add("is-instant", "is-in", "is-back");
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.querySelectorAll("[data-split]").forEach(function (el) { el.classList.add("is-in"); });
      if (fullIntro) {
        mark.classList.add("is-in");
        setTimeout(function () { placeMark(); mark.classList.add("is-back"); }, LOGO_MS);
        try { sessionStorage.setItem("bb-intro", "1"); } catch (e) {}
      }
    });
  });

  /* Gentle reveal on scroll */
  var items = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Masonry that keeps the photographer's order reading left to right:
     each tile goes, in order, into the currently shortest column. */
  var masons = [];
  document.querySelectorAll(".masonry").forEach(function (m) {
    var tiles = Array.prototype.slice.call(m.querySelectorAll(":scope > .tile"));
    m._order = tiles; m._cols = 0;
    masons.push(m);
  });
  function colCount(m) {
    var w = m.clientWidth;
    if (window.innerWidth <= 560) return 2;
    return Math.max(1, Math.min(3, Math.floor((w + 12) / (260 + 12))));
  }
  function layout(m, force) {
    var n = colCount(m);
    if (!force && n === m._cols) return;
    m._cols = n;
    var cols = [], heights = [];
    for (var i = 0; i < n; i++) { var c = document.createElement("div"); c.className = "mcol"; cols.push(c); heights.push(0); }
    m._order.forEach(function (t) {
      if (t.classList.contains("is-filtered")) { cols[0].appendChild(t); return; }
      var img = t.querySelector("img"), r = img ? (+img.getAttribute("height") / +img.getAttribute("width")) || 1 : 1;
      var k = heights.indexOf(Math.min.apply(null, heights));
      cols[k].appendChild(t); heights[k] += r;
    });
    m.innerHTML = ""; cols.forEach(function (c) { m.appendChild(c); });
    m.classList.add("is-js");
  }
  masons.forEach(function (m) { layout(m, true); });
  var resizeT;
  window.addEventListener("resize", function () { clearTimeout(resizeT); resizeT = setTimeout(function () { masons.forEach(function (m) { layout(m, false); }); }, 120); });

  /* Text-tab filters */
  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var scope = document.querySelector(group.getAttribute("data-tabs"));
    group.addEventListener("click", function (e) {
      var b = e.target.closest(".tab"); if (!b || !scope) return;
      group.querySelectorAll(".tab").forEach(function (t) { t.setAttribute("aria-pressed", t === b); });
      var f = b.getAttribute("data-filter");
      scope.querySelectorAll("[data-cat]").forEach(function (el) {
        el.classList.toggle("is-filtered", f !== "all" && el.getAttribute("data-cat") !== f);
      });
      if (scope._order) layout(scope, true);
    });
  });

  /* Vimeo thumbnails (via Vimeo's public oEmbed) */
  document.querySelectorAll("[data-vimeo-thumb]").forEach(function (img) {
    var url = img.getAttribute("data-vimeo-thumb");
    fetch("https://vimeo.com/api/oembed.json?width=1280&url=" + encodeURIComponent(url))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.thumbnail_url) { img.classList.remove("is-loaded"); img.src = d.thumbnail_url; watchImg(img); } })
      .catch(function () {});
  });

  /* Lightbox: image galleries and video */
  var lb = document.querySelector(".lightbox");
  if (!lb) return;
  var stage = lb.querySelector(".lb-stage"), title = lb.querySelector(".lb-title"), count = lb.querySelector(".lb-count");
  var list = [], idx = 0, label = "", lastFocus = null;

  function render() {
    var it = list[idx];
    stage.innerHTML = "";
    if (it.video) {
      var w = document.createElement("div"); w.className = "lb-video";
      var f = document.createElement("iframe");
      f.src = it.video; f.title = label; f.allow = "autoplay; fullscreen; picture-in-picture"; f.allowFullscreen = true;
      w.appendChild(f); stage.appendChild(w);
    } else {
      var img = new Image();
      img.alt = it.alt || label; img.src = it.src;
      stage.appendChild(img); watchImg(img);
      var next = list[(idx + 1) % list.length]; if (next && next.src) { var pre = new Image(); pre.src = next.src; }
    }
    title.textContent = it.title || label;
    count.textContent = list.length > 1 ? (idx + 1) + " / " + list.length : "";
  }
  function open(t) {
    lastFocus = t;
    label = t.getAttribute("data-title") || "";
    if (t.hasAttribute("data-video")) {
      list = [{ video: t.getAttribute("data-video") }];
      idx = 0;
    } else if (t.hasAttribute("data-gallery")) {
      list = JSON.parse(t.getAttribute("data-gallery")).map(function (s) { return { src: s }; });
      idx = 0;
    } else {
      var group = t.closest("[data-group]");
      var tiles = (group._order || Array.prototype.slice.call(group.querySelectorAll("[data-full]"))).filter(function (el) { return !el.classList.contains("is-filtered"); });
      list = tiles.map(function (el) { return { src: el.getAttribute("data-full"), alt: (el.querySelector("img") || {}).alt, title: el.getAttribute("data-title") }; });
      idx = Math.max(0, tiles.indexOf(t));
    }
    lb.classList.toggle("has-nav", list.length > 1);
    render();
    lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("lb-open");
    lb.querySelector(".lb-close").focus();
  }
  function close() {
    lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("lb-open");
    setTimeout(function () { stage.innerHTML = ""; }, 200);
    if (lastFocus) lastFocus.focus();
  }
  function go(d) { idx = (idx + d + list.length) % list.length; render(); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open]");
    if (t) { e.preventDefault(); open(t); }
  });
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", function () { go(-1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { go(1); });
  stage.addEventListener("click", function (e) { if (e.target === stage) close(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && list.length > 1) go(1);
    else if (e.key === "ArrowLeft" && list.length > 1) go(-1);
    else if (e.key === "Tab") {
      var f = Array.prototype.filter.call(lb.querySelectorAll("button, iframe"), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  var sx = null;
  lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (sx === null || list.length < 2) return;
    var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); sx = null;
  });
})();
