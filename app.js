// Sheria A.I. MVP web app (public test). The engine runs here in the browser in template mode: the same engine and
// corpus as the Engine Prototype and the API (engine/worker.js), and the same reply shape (engine/shape.js).
// Nothing typed leaves the device: no network calls, no model, no keys, nothing stored.
(function () {
  "use strict";
  var T = {
    sw: {
      hello: "Habari!", homeTitle: "Una swali la kisheria?", topicsLabel: "Mada", inputPh: "Andika swali lako…", send: "Tuma", back: "Rudi",
      advocate: "Ongea na wakili", lawyer: "Wakili", ask: "Swali lako", prompt: "Chagua swali, au andika lako:",
      privacy: "Usiandike jina lako, namba ya simu wala namba ya kitambulisho.",
      notice: "Majaribio: majibu haya si ushauri wa kisheria na hayajakaguliwa na wakili. Usiandike jina, simu au namba ya kitambulisho.",
      notSure: "Sina uhakika wa kutosha kujibu hili, kwa hiyo sitabahatisha.",
      showLaw: "Maandishi ya sheria", hideLaw: "Ficha maandishi", official: "Maandishi rasmi ya sheria (Kiingereza)",
      amended: "Imerekebishwa", draft: "Maelezo rahisi ni rasimu: yanasubiri ukaguzi wa wakili.", empty: "Andika swali lako kwanza.", tooLong: "Swali ni refu mno: tumia herufi zisizozidi 2,000.",
      sheetBody: "Huduma ya kuongea na wakili haijaanza katika toleo hili la majaribio. Kwa sasa, wasiliana na wakili au msaidizi wa kisheria (paralegal) wa eneo lako.",
      close: "Sawa", failed: "Imeshindikana kupakia sheria. Funga ukurasa kisha ujaribu tena.",
      version: function (v) { return "Toleo la majaribio · sheria " + v.laws + " · " + v.corpus + " · " + v.built; }
    },
    en: {
      hello: "Hello!", homeTitle: "Got a legal question?", topicsLabel: "Topics", inputPh: "Type your question…", send: "Send", back: "Back",
      advocate: "Talk to an advocate", lawyer: "Advocate", ask: "Your question", prompt: "Pick a question, or type your own:",
      privacy: "Do not type your name, phone number or ID number.",
      notice: "Test version: these answers are not legal advice and have not been checked by an advocate. Do not type your name, phone or ID number.",
      notSure: "I’m not sure enough to answer this, so I won’t guess.",
      showLaw: "The law’s text", hideLaw: "Hide the text", official: "The official text of the law",
      amended: "Amended", draft: "The plain explanation is a draft, awaiting an advocate's review.", empty: "Please type your question first.", tooLong: "The question is too long: use at most 2,000 characters.",
      sheetBody: "Talking to an advocate is not available in this test version yet. For now, contact an advocate or a paralegal near you.",
      close: "OK", failed: "The laws could not be loaded. Close the page and try again.",
      version: function (v) { return "Test version · " + v.laws + " laws · " + v.corpus + " · " + v.built; }
    }
  };
  var ICON = {
    land: "M3 20l5-11 4 6 3-4 6 9zM17 4.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z",
    inherit: "M3 11l9-7 9 7v9H3zM12 17s-3-1.8-3-3.6a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.8-3 3.6-3 3.6z",
    work: "M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5h6v2M3 13h18",
    debt: "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5z"
  };
  // Each topic offers questions the engine answers from the loaded laws (checked by eval/test_ui.js)
  var TOPICS = (window.SHERIA_TOPICS || []);
  var LAW_MARK = "M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z";

  var lang = "sw", topic = null, E = null, S = null;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(d, size, stroke) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("width", size); s.setAttribute("height", size); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none");
    s.setAttribute("stroke", stroke || "currentColor"); s.setAttribute("stroke-width", "2"); s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.appendChild(p); return s;
  }
  function avatar() { var a = el("div", "av"); a.appendChild(svg(LAW_MARK, 15)); return a; }
  function botRow(child) { var r = el("div", "row rise"); r.appendChild(avatar()); r.appendChild(child); return r; }

  function applyLang() {
    var t = T[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-t]").forEach(function (n) { n.textContent = t[n.getAttribute("data-t")]; });
    document.querySelectorAll("[data-aria]").forEach(function (n) { n.setAttribute("aria-label", t[n.getAttribute("data-aria")]); });
    ["home-ask", "chat-ask"].forEach(function (id) { $(id).placeholder = t.inputPh; });
    document.querySelectorAll(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    $("notice").textContent = t.notice;
    $("back").setAttribute("aria-label", t.back);
    $("chat-title").textContent = topic ? topic[lang].name : t.ask;
    if (window.SHERIA_BUILD) $("version").textContent = t.version(window.SHERIA_BUILD);
    renderTopics();
  }
  function renderTopics() {
    var box = $("topics"); box.textContent = "";
    TOPICS.forEach(function (tp) {
      var b = el("button", "topic tap"); b.type = "button";
      var ico = el("div", "ico"); ico.style.background = tp.tint; ico.style.color = tp.ink; ico.appendChild(svg(ICON[tp.id], 24));
      b.appendChild(ico); b.appendChild(el("span", "name", tp[lang].name));
      b.addEventListener("click", function () { openChat(tp); });
      box.appendChild(b);
    });
  }
  function show(screen) {
    $("home").hidden = screen !== "home"; $("chat").hidden = screen !== "chat";
    $("brand").hidden = screen !== "home"; $("back").hidden = screen !== "chat";
  }
  function openChat(tp) {
    topic = tp || null; $("msgs").textContent = ""; show("chat"); applyLang();
    if (topic) {
      $("msgs").appendChild(botRow(el("div", "bubble", T[lang].prompt)));
      var chips = el("div", "chips"); chips.id = "chips";
      topic[lang].chips.forEach(function (q) {
        var c = el("button", "chip tap", q); c.type = "button";
        c.addEventListener("click", function () { chips.remove(); ask(q); });
        chips.appendChild(c);
      });
      $("msgs").appendChild(chips);
    }
  }
  function scrollEnd() { var m = $("msgs"); m.scrollTop = m.scrollHeight; }

  function citeChip(c, lg) {
    var b = el("div", "cite"); b.appendChild(svg("M6 3h9l4 4v14H6zM14 3v5h5", 14));
    var title = lg === "sw" && c.law_title_sw ? c.law_title_sw : c.law_title_en;
    b.appendChild(el("span", null, c.label + " · " + title));
    return b;
  }
  function answerCard(r) {
    var t = T[r.lang] || T[lang], a = r.answer, card = el("div", "bubble card");
    if (a.plain && a.plain.text) card.appendChild(el("p", "plain", a.plain.text));
    card.appendChild(el("p", "lead", a.lead));
    var primary = r.citations.filter(function (c) { return c.role === "primary"; })[0];
    if (primary) card.appendChild(citeChip(primary, r.lang));
    var q = el("blockquote", "quote", a.quote); card.appendChild(q);
    (r.amendments || []).forEach(function (m) { card.appendChild(el("p", "amend", t.amended + ": " + (m.warning || m.label))); });
    (a.badges || []).forEach(function (b) { card.appendChild(el("p", "badge", b)); });
    if (a.plain && a.plain.text) card.appendChild(el("p", "status", a.plain.source === "explainer" ? t.draft : a.plain.status));
    // The next step's rule is quoted only when it is not the section already quoted above
    var nq = r.next_step.quote && r.next_step.quote.trim() !== (a.quote || "").trim() ? " " + r.next_step.quote : "";
    var next = el("p", "next"); next.textContent = r.next_step.text.replace(/:\s*$/, nq ? ":" : ".") + nq;
    card.appendChild(next);
    var full = null;
    if (a.full_text && a.full_text !== a.quote) { full = el("blockquote", "quote", a.full_text); full.hidden = true; full.setAttribute("aria-label", t.official); card.insertBefore(full, next); }
    var btns = el("div", "btns");
    if (full) {
      var tog = el("button", "ghost tap", t.showLaw); tog.type = "button"; tog.setAttribute("aria-expanded", "false");
      tog.addEventListener("click", function () { full.hidden = !full.hidden; tog.textContent = full.hidden ? t.showLaw : t.hideLaw; tog.setAttribute("aria-expanded", String(!full.hidden)); });
      btns.appendChild(tog);
    }
    var adv = el("button", "outline tap", t.lawyer); adv.type = "button"; adv.addEventListener("click", openSheet); btns.appendChild(adv);
    card.appendChild(btns);
    return botRow(card);
  }
  function referralCard(r) {
    var t = T[r.lang] || T[lang], card = el("div", "bubble card referral");
    var head = el("div", "head"); head.appendChild(svg("M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM12 8v4M12 16h.01", 20, "#8A5A00"));
    head.appendChild(el("span", null, t.notSure)); card.appendChild(head);
    if (r.message) card.appendChild(el("p", null, r.message));
    if (r.next_step && r.next_step.text) card.appendChild(el("p", "next", r.next_step.text));
    var adv = el("button", "dark tap", t.advocate); adv.type = "button"; adv.addEventListener("click", openSheet); card.appendChild(adv);
    return botRow(card);
  }
  function ask(q) {
    q = (q || "").trim();
    var t = T[lang];
    if (!q) { $("msgs").appendChild(botRow(el("div", "bubble", t.empty))); scrollEnd(); return; }
    if (q.length > 2000) { $("msgs").appendChild(botRow(el("div", "bubble", t.tooLong))); scrollEnd(); return; }
    var chips = $("chips"); if (chips) chips.remove();
    $("msgs").appendChild(el("div", "user rise", q));
    var r;
    try { r = S.shape(E.run(q), "template", false); } catch (e) { r = { kind: "referral", lang: lang, message: t.failed, next_step: null }; }
    var row = r.kind === "answer" && r.answer ? answerCard(r) : referralCard(r);
    $("msgs").appendChild(row);
    // Show the start of the reply, not its end: the person reads it from the top
    row.scrollIntoView({ block: "start" });
  }
  function openSheet() { $("sheet").hidden = false; $("sheet-close").focus(); }
  function closeSheet() { $("sheet").hidden = true; }

  function start() {
    var D = window.SHERIA_DATA;
    try {
      E = window.SheriaEngine.create({ corpus: D.corpus, registry: D.registry, glossary: D.glossary, holidays: D.holidays, forms: D.forms, templates: D.templates });
      S = window.SheriaShape.makeShaper(D.registry);
    } catch (e) { $("loading-text").textContent = T.sw.failed + " / " + T.en.failed; return; }
    document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { lang = b.getAttribute("data-lang"); applyLang(); }); });
    $("back").addEventListener("click", function () { topic = null; show("home"); applyLang(); });
    $("home-form").addEventListener("submit", function (e) { e.preventDefault(); var v = $("home-ask").value; $("home-ask").value = ""; openChat(null); ask(v); });
    $("chat-form").addEventListener("submit", function (e) { e.preventDefault(); var v = $("chat-ask").value; $("chat-ask").value = ""; ask(v); });
    document.querySelectorAll("[data-open-sheet]").forEach(function (b) { b.addEventListener("click", openSheet); });
    $("sheet-close").addEventListener("click", closeSheet);
    $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) closeSheet(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
    applyLang(); show("home");
    $("loading").hidden = true;
  }
  if (window.SHERIA_DATA && window.SheriaEngine && window.SheriaShape) start();
  else { $("loading-text").textContent = T.sw.failed + " / " + T.en.failed; }
})();
