// Shared by every page: language switch, mobile menu, anchor offset under the sticky header.
(function () {
  var root = document.documentElement;
  function pick() {
    try { var s = localStorage.getItem("jvar-lang"); if (s === "en" || s === "ru") return s; } catch (e) {}
    return (navigator.language || "en").toLowerCase().indexOf("ru") === 0 ? "ru" : "en";
  }
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("site-nav");
  function menuOpen() { return btn && btn.getAttribute("aria-expanded") === "true"; }
  function labels(l) {
    document.querySelectorAll("[data-aria-" + l + "]").forEach(function (e) {
      var open = e === btn && menuOpen();
      e.setAttribute("aria-label", e.getAttribute("data-aria-" + l + (open ? "-open" : "")) || e.getAttribute("data-aria-" + l));
    });
  }
  function apply(l) {
    root.setAttribute("data-lang", l);
    // a page written in one language (a guide) keeps that language for its text; only the interface switches
    root.setAttribute("lang", root.getAttribute("data-content-lang") || l);
    document.querySelectorAll(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === l)); });
    var t = document.querySelector('meta[name="title-' + l + '"]');
    if (t) document.title = t.content;
    labels(l);
    document.dispatchEvent(new CustomEvent("jvar:lang", { detail: l }));
  }
  window.JVAR_LANG = function () { return root.getAttribute("data-lang") || "en"; };
  apply(pick());
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".lang button");
    if (!b) return;
    try { localStorage.setItem("jvar-lang", b.dataset.lang); } catch (err) {}
    apply(b.dataset.lang);
  });

  // ---- mobile menu: explicit button, Esc closes, focus returns to the button
  function setMenu(open, focusBack) {
    if (!btn || !nav) return;
    btn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
    labels(window.JVAR_LANG());
    if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
    else if (focusBack) btn.focus();
  }
  if (btn && nav) {
    btn.addEventListener("click", function () { setMenu(!menuOpen(), true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menuOpen()) { e.preventDefault(); setMenu(false, true); } });
    document.addEventListener("click", function (e) { if (menuOpen() && !nav.contains(e.target) && !btn.contains(e.target)) setMenu(false, false); });
    nav.addEventListener("focusout", function (e) {
      if (menuOpen() && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== btn && getComputedStyle(btn).display !== "none") setMenu(false, false);
    });
    var mq = window.matchMedia("(min-width: 961px)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { setMenu(false, false); });
  }

  // ---- anchors land below the sticky header
  var head = document.querySelector(".chart-head");
  function headH() { if (head) root.style.setProperty("--head-h", head.offsetHeight + "px"); }
  headH();
  window.addEventListener("resize", headH);
  document.addEventListener("jvar:lang", headH);

  // ---- contents of a reading page: always open beside the text, folded above it on narrow screens;
  // the section being read is marked (aria-current) as the page scrolls
  var toc = document.querySelector(".toc");
  if (toc) {
    var wide = window.matchMedia("(min-width: 961px)");
    var fold = function () { toc.open = wide.matches; };
    fold();
    (wide.addEventListener ? wide.addEventListener.bind(wide, "change") : wide.addListener.bind(wide))(fold);
    toc.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || wide.matches) return;
      // fold the list first, then go: folding changes the page height, so the jump is made afterwards
      var t = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
      if (!t) return;
      e.preventDefault();
      toc.open = false;
      history.pushState(null, "", a.getAttribute("href"));
      t.scrollIntoView({ block: "start" });
      t.setAttribute("tabindex", "-1");
      t.focus({ preventScroll: true });
    });
    var links = {}, targets = [];
    toc.querySelectorAll('a[href^="#"]').forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1)), t = id && document.getElementById(id);
      if (!t) return;
      (links[id] = links[id] || []).push(a);
      if (targets.indexOf(t) < 0) targets.push(t);
    });
    var current = null;
    var mark = function () {
      var line = (parseFloat(getComputedStyle(root).getPropertyValue("--head-h")) || 64) + 24, pick = null;
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        if (!t.offsetParent && t.getClientRects().length === 0) continue; // hidden (other language)
        if (t.getBoundingClientRect().top <= line + 8) pick = t; else break;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        // at the very bottom the last visible section is the one being read
        for (var j = targets.length - 1; j >= 0; j--) if (targets[j].getClientRects().length) { pick = targets[j]; break; }
      }
      var id = pick ? pick.id : null;
      if (id === current) return;
      if (current && links[current]) links[current].forEach(function (a) { a.removeAttribute("aria-current"); });
      if (id && links[id]) links[id].forEach(function (a) { a.setAttribute("aria-current", "true"); });
      current = id;
    };
    if (targets.length) {
      var queued = false;
      window.addEventListener("scroll", function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; mark(); });
      }, { passive: true });
      document.addEventListener("jvar:lang", mark);
      mark();
    }
  }
})();
