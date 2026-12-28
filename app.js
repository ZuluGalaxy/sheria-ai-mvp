// Sheria A.I. MVP web app (public test). The engine runs here in the browser in template mode: the same engine and
// corpus as the Engine Prototype and the API (engine/worker.js), and the same reply shape (engine/shape.js).
// Nothing typed leaves the device: no network calls, no model, no keys, nothing stored.
(function () {
  "use strict";
  var T = {
    sw: {
      hello: "Habari!", homeTitle: "Una swali la kisheria?", topicsLabel: "Mada", inputPh: "Andika swali lako…", send: "Tuma", back: "Rudi",
      advocate: "Ongea na wakili", lawyer: "Wakili", ask: "Swali lako", prompt: "Chagua swali, au andika lako:",
      privacy: "Usiandike majina wala namba.",
      privacyFull: "Usiandike jina lako wala la mtu mwingine, namba ya simu, wala namba ya kitambulisho (NIDA, TIN). Eleza tu kilichotokea.",
      tag: "Majaribio · si ushauri wa kisheria", more: "Uliza swali jingine…", ruleShow: "Soma kanuni", ruleHide: "Ficha kanuni", again: "Swali Jipya", law: "Kifungu chote", lessLaw: "Ficha kifungu",
      says: "inasema:", readSw: "Soma kwa Kiswahili", hideSw: "Soma kwa Kiingereza", check: "Maandishi yanasubiri ukaguzi", menu: "Menyu", help: "Msaada",
      mNew: "Swali Jipya", mHome: "Nyumbani", mAdvocate: "Ongea Na Wakili", mLaw: "Sheria", mLaws: "Sheria Na Kanuni", soon: "Inakuja", mTopics: "Mada",
      mTerms: "Masharti Na Sera Ya Faragha", mAbout: "Kuhusu Sheria A.I.",
      introTitle: "Karibu Sheria A.I.", introBody: ["Majibu yanatoka kwenye sheria rasmi. Si ushauri wa kisheria."], start: "Anza",
      termsTitle: "Masharti na sera ya faragha",
      termsBody: ["Hili ni toleo la majaribio. Majibu yake ni taarifa, si ushauri wa kisheria, na hayajakaguliwa na wakili. Kwa jambo lako mwenyewe, ongea na wakili.",
        "Kila jibu linanukuu maandishi rasmi ya sheria na kifungu chake. Maandishi rasmi ya sheria nyingi ni ya Kiingereza; tafsiri ya Kiswahili, ikionyeshwa, ni tafsiri ya kifungu hicho hicho.",
        "Usiandike jina lako wala la mtu mwingine, namba ya simu, wala namba ya kitambulisho (NIDA, TIN).",
        "Unachoandika kinabaki kwenye simu yako: hakitumwi popote wala hakihifadhiwi."],
      aboutTitle: "Kuhusu Sheria A.I.",
      aboutBody: ["Sheria A.I. ni msaidizi wa kisheria wa Kiswahili kwa Tanzania. Hujibu kwa kunukuu kifungu halisi cha sheria, au husema wazi isipoweza kujibu, na kukupa hatua inayofuata."],
      soonTitle: "Sheria Na Kanuni", soonBody: ["Inakuja hivi karibuni: kusoma sheria, kanuni na matangazo kwa jina na kifungu."],
      notSure: "Sina uhakika wa kutosha kujibu hili, kwa hiyo sitabahatisha.",
      showLaw: "Maandishi ya sheria", hideLaw: "Ficha maandishi", official: "Maandishi rasmi ya sheria (Kiingereza)", trans: "Tafsiri ya Kiswahili ya kifungu hiki · Kiswahili translation of this section", transOfficial: "Toleo la Kiswahili la sheria hii · Kiswahili version of this law", officialEn: "Maandishi rasmi (Kiingereza):",
      amended: "Imerekebishwa", draft: "Maelezo rahisi ni rasimu: yanasubiri ukaguzi wa wakili.", empty: "Andika swali lako kwanza.", tooLong: "Swali ni refu mno: tumia herufi zisizozidi 2,000.",
      sheetBody: "Huduma ya kuongea na wakili haijaanza katika toleo hili la majaribio. Kwa sasa, wasiliana na wakili au msaidizi wa kisheria (paralegal) wa eneo lako.",
      cmaGo: "Hesabu muda wangu wa CMA", cmaTitle: "Muda wa CMA", stepOf: function (n) { return "Hatua " + n + " kati ya 2"; }, count: "Hesabu", pickDate: "Chagua tarehe kwanza.", pastDate: "Chagua tarehe ya leo au iliyopita.",
      lastDay: "Siku ya mwisho kuwasilisha CMA", lastWas: "Siku ya mwisho ilikuwa", how: "Jinsi ilivyohesabiwa", hideHow: "Ficha hesabu", file: "Jinsi ya kuiwasilisha", hideFile: "Ficha maelezo", secShow: "Soma kifungu", secHide: "Ficha kifungu",
      routeOff: "Hatuwezi kukamilisha hatua hii kwa uhakika kutoka kwenye sheria tulizonazo. Ongea na wakili.",
      close: "Sawa", failed: "Imeshindikana kupakia sheria. Funga ukurasa kisha ujaribu tena.",
      version: function (v) { return "Toleo la majaribio · sheria " + v.laws + " · " + v.corpus + " · " + v.built; }
    },
    en: {
      hello: "Hello!", homeTitle: "Got a legal question?", topicsLabel: "Topics", inputPh: "Type your question…", send: "Send", back: "Back",
      advocate: "Talk to an advocate", lawyer: "Advocate", ask: "Your question", prompt: "Pick a question, or type your own:",
      privacy: "Do not type names or numbers.",
      privacyFull: "Do not type your name or anyone else's, a phone number, or an ID number (NIDA, TIN). Just say what happened.",
      tag: "Test · not legal advice", more: "Ask another question…", ruleShow: "Read the rule", ruleHide: "Hide the rule", again: "New Question", law: "Full section", lessLaw: "Hide the section",
      says: "says:", check: "Text awaiting review", menu: "Menu", help: "Help",
      mNew: "New Question", mHome: "Home", mAdvocate: "Talk To An Advocate", mLaw: "Law", mLaws: "Laws And Regulations", soon: "Coming soon", mTopics: "Topics",
      mTerms: "Terms And Privacy Policy", mAbout: "About Sheria A.I.",
      introTitle: "Welcome to Sheria A.I.", introBody: ["Answers come from the official law. This is not legal advice."], start: "Start",
      termsTitle: "Terms and privacy policy",
      termsBody: ["This is a test version. Its answers are information, not legal advice, and have not been checked by an advocate. For your own matter, talk to an advocate.",
        "Every answer quotes the official text of the law and its section. The official text of most laws is in English; a Kiswahili translation, where shown, is a translation of that same section.",
        "Do not type your name or anyone else's, a phone number, or an ID number (NIDA, TIN).",
        "What you type stays on your phone: it is not sent anywhere or stored."],
      aboutTitle: "About Sheria A.I.",
      aboutBody: ["Sheria A.I. is a Kiswahili-first legal assistant for Tanzania. It answers by quoting the exact section of the law, or says plainly when it cannot answer, and gives you a next step."],
      soonTitle: "Laws And Regulations", soonBody: ["Coming soon: read laws, regulations and notices by title and section."],
      notSure: "I’m not sure enough to answer this, so I won’t guess.",
      showLaw: "The law’s text", hideLaw: "Hide the text", official: "The official text of the law", trans: "Kiswahili translation of this section", transOfficial: "Kiswahili version of this law", officialEn: "Official text:",
      amended: "Amended", draft: "The plain explanation is a draft, awaiting an advocate's review.", empty: "Please type your question first.", tooLong: "The question is too long: use at most 2,000 characters.",
      sheetBody: "Talking to an advocate is not available in this test version yet. For now, contact an advocate or a paralegal near you.",
      cmaGo: "Work out my CMA deadline", cmaTitle: "CMA deadline", stepOf: function (n) { return "Step " + n + " of 2"; }, count: "Work it out", pickDate: "Pick a date first.", pastDate: "Pick today's date or an earlier one.",
      lastDay: "Last day to refer to the CMA", lastWas: "The last day was", how: "How it was counted", hideHow: "Hide the count", file: "How to file it", hideFile: "Hide the details", secShow: "Read the section", secHide: "Hide the section",
      routeOff: "We cannot complete this step reliably from the laws we hold. Please speak to an advocate.",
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

  var lang = "sw", topic = null, E = null, S = null, CMA = null, route = null, chatTop = 0, answered = false, sheetFrom = null;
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
    $("back").setAttribute("aria-label", t.back);
    $("chat-ask").placeholder = answered ? t.more : t.inputPh;
    $("chat-title").textContent = route ? t.cmaTitle : topic ? topic[lang].name : t.ask;
    renderTopics(); renderMenuTopics();
    if (route) renderRoute();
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
  function renderMenuTopics() {
    var box = $("menu-topics"); box.textContent = "";
    TOPICS.forEach(function (tp) {
      var b = el("button", "it"); b.type = "button"; b.appendChild(svg(ICON[tp.id], 18)); b.appendChild(el("span", null, tp[lang].name));
      b.addEventListener("click", function () { closeMenu(); openChat(tp); });
      box.appendChild(b);
    });
  }
  function openMenu() { $("drawer").hidden = false; $("menu-btn").setAttribute("aria-expanded", "true"); var f = $("drawer").querySelector(".it"); if (f) f.focus(); }
  function closeMenu() { $("drawer").hidden = true; $("menu-btn").setAttribute("aria-expanded", "false"); }
  function newQuestion() { openChat(null); $("chat-ask").focus(); }
  function show(screen) {
    if (screen !== "route") route = null;
    $("home").hidden = screen !== "home"; $("chat").hidden = screen !== "chat"; $("route").hidden = screen !== "route";
    $("brand").hidden = screen !== "home"; $("back").hidden = screen === "home";
  }
  function openChat(tp) {
    topic = tp || null; answered = false; $("msgs").textContent = ""; show("chat"); applyLang();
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

  // The law and section come from the engine's own lead ("Kwa mujibu wa X, kifungu 34(6), maandishi rasmi yanasema:"),
  // shown as "X, kifungu 34(6), inasema:", with the short label (rule 1) and the English title while the Kiswahili one is a draft
  function saysLine(a, c, lg, t) {
    var m = /^(?:Kwa mujibu wa|Under the) (.+), (?:maandishi rasmi yanasema|the official text says):\s*$/.exec(a.lead || "");
    var text = m ? m[1] + ", " + t.says : a.lead;
    if (c && lg === "sw" && c.law_title_sw && /^draft/.test(c.law_title_sw_status || "") && c.law_title_en && text.indexOf(c.law_title_sw) === 0)
      text = c.law_title_sw + " (" + c.law_title_en + ")" + text.slice(c.law_title_sw.length);
    var b = el("div", "says");
    if (c) { var chip = el("span", "cite"); chip.appendChild(svg("M6 3h9l4 4v14H6zM14 3v5h5", 14)); chip.appendChild(el("span", null, c.label)); b.appendChild(chip); }
    b.appendChild(el("p", null, text));
    return b;
  }
  var OCR = /^(Maandishi ya OCR|OCR text)/;
  function transBox(x, t) {
    var b = el("div", "trans");
    // An official Kiswahili version (GN 711/2020 for Cap. 407) is labelled "Toleo la Kiswahili la sheria hii" (a version of the law, founder 27 Dec); our own rendering only as a translation of this section, never as a version of the law (founder, 27 Dec: no "unofficial" or review wording on screen)
    b.appendChild(el("p", "transtag", x.status === "official_translation" ? t.transOfficial + (x.source ? " · " + x.source : "")
      : t.trans));
    b.appendChild(el("p", "transtext", x.text));
    return b;
  }
  function answerCard(r) {
    var t = T[r.lang] || T[lang], a = r.answer, card = el("div", "bubble card");
    if (a.plain && a.plain.text) card.appendChild(el("p", "plain", a.plain.text));
    var primary = r.citations.filter(function (c) { return c.role === "primary"; })[0];
    card.appendChild(saysLine(a, primary, r.lang, t));
    // Check notes about the source (OCR) sit behind "Kifungu chote", with a short marker here; other badges stay in view
    var notes = (a.badges || []).filter(function (b) { return OCR.test(b); }), shown = (a.badges || []).filter(function (b) { return !OCR.test(b); });
    if (notes.length) card.appendChild(el("p", "marker", "⚠ " + t.check));
    // UX-006 (founder, 27 Dec): one version of the law on screen at a time. The official English shows first; on a Kiswahili screen
    // "Soma kwa Kiswahili" swaps it for the Kiswahili translation (quote, full section, next step's rule), and "Soma kwa Kiingereza"
    // swaps back. English text that has a translation carries the class "hasw"; the citation line stays in view in both states.
    var sw = r.lang === "sw" ? a.quote_sw : null;
    card.appendChild(el("blockquote", "quote" + (sw ? " hasw" : ""), a.quote));
    var swBtn = null;
    if (sw) card.appendChild(transBox(sw, t));
    // Issue #67: the button is offered when any part (the quote, the full section or the next step's rule) has Kiswahili
    var nsw0 = r.lang === "sw" && r.next_step.quote_sw && r.next_step.quote && r.next_step.quote.trim() !== (a.quote || "").trim();
    if (sw || (r.lang === "sw" && a.full_text_sw && a.full_text && a.full_text !== a.quote) || nsw0 || (r.lang === "sw" && (r.amendments || []).some(function (m) { return m.quote_sw; }))) {
      swBtn = el("button", "readsw tap"); swBtn.type = "button"; swBtn.appendChild(svg("M7 7h11l-3-3M17 17H6l3 3", 14)); swBtn.appendChild(el("span", "swlbl", t.readSw)); // UX-002 A3: small centred pill (founder, 27 Dec)
      swBtn.setAttribute("aria-expanded", "false");
      card.appendChild(swBtn);
    }
    // Amendment warnings stay in view: they change what the law says
    (r.amendments || []).forEach(function (m) { card.appendChild(el("p", "amend", t.amended + ": " + String(m.warning || m.label).replace(/^(Onyo|Warning):\s*/i, "")));
      // The amending law's own words stand beside the older text, never folded away: s.41 alone still says "not less than twelve months" (28 Dec)
      if (m.quote) {
        var q = el("div", "amendlaw"), qsw = r.lang === "sw" ? m.quote_sw : null; q.appendChild(el("p", "amendref", m.label));
        q.appendChild(el("blockquote", "quote" + (qsw ? " hasw" : ""), m.quote)); if (qsw) q.appendChild(transBox(qsw, t));
        card.appendChild(q);
      } });
    shown.forEach(function (b) { card.appendChild(el("p", "badge", b)); });
    var nsw = r.lang === "sw" && r.next_step.quote_sw ? r.next_step.quote_sw.text : "";
    var nq = r.next_step.quote && r.next_step.quote.trim() !== (a.quote || "").trim() ? " " + r.next_step.quote : "";
    var fsw = r.lang === "sw" ? a.full_text_sw : null;
    var hasFull = a.full_text && a.full_text !== a.quote, draft = a.plain && a.plain.text;
    var full = null;
    if (hasFull || notes.length || draft || primary) {
      full = el("div", "fulltext"); full.hidden = true; full.setAttribute("aria-label", t.official);
      if (hasFull) {
        full.appendChild(el("blockquote", "quote" + (fsw ? " hasw" : ""), a.full_text));
        if (fsw) full.appendChild(transBox(fsw, t));
      }
      notes.forEach(function (b) { full.appendChild(el("p", "badge", b)); });
      if (draft) full.appendChild(el("p", "status", a.plain.source === "explainer" ? t.draft : a.plain.status));
      if (primary && primary.law_title_en) full.appendChild(el("p", "status", primary.label + " · " + primary.law_title_en + (primary.version ? " · " + primary.version : "")));
      card.appendChild(full);
    }
    var btns = el("div", "btns");
    if (full) {
      var tog = el("button", "ghost tap", t.law); tog.type = "button"; tog.setAttribute("aria-expanded", "false");
      tog.addEventListener("click", function () { full.hidden = !full.hidden; tog.textContent = full.hidden ? t.law : t.lessLaw; tog.setAttribute("aria-expanded", String(!full.hidden)); });
      btns.appendChild(tog);
    }
    var again = el("button", "outline tap", t.again); again.type = "button"; again.addEventListener("click", newQuestion); btns.appendChild(again);
    card.appendChild(btns);
    var wrap = el("div", "replies");
    wrap.appendChild(botRow(card));
    // The next step is its own short card under the answer
    // UX-007 (founder, 27 Dec): the sentence names its rule and ends there; "Soma kanuni · <label>" opens the rule's words,
    // which the UX-006 language button swaps like the quote. No law text sits inside the sentence
    var nlab = r.next_step.citation && r.next_step.citation.label;
    var next = el("div", "bubble card nextcard");
    next.appendChild(el("p", null, r.next_step.text.replace(/:\s*$/, nq && nlab ? " (" + nlab + ")." : ".")));
    if (nq) {
      var rule = el("div", "fulltext"); rule.hidden = true;
      rule.appendChild(el("blockquote", "quote" + (nsw ? " hasw" : ""), nq.trim()));
      if (nsw) rule.appendChild(transBox(r.next_step.quote_sw, t));
      var rb = el("button", "readsw tap", t.ruleShow + (nlab ? " · " + nlab : "")); rb.type = "button"; rb.setAttribute("aria-expanded", "false");
      rb.addEventListener("click", function () { rule.hidden = !rule.hidden; rb.textContent = (rule.hidden ? t.ruleShow : t.ruleHide) + (nlab ? " · " + nlab : ""); rb.setAttribute("aria-expanded", String(!rule.hidden)); });
      next.appendChild(rb); next.appendChild(rule);
    }
    if (CMA && cmaFits(r)) {
      var go = el("button", "cta tap", t.cmaGo); go.type = "button"; go.addEventListener("click", openRoute); next.appendChild(go);
    }
    wrap.appendChild(botRow(next));
    if (swBtn) swBtn.addEventListener("click", function () {
      var on = wrap.classList.toggle("showsw"); swBtn.querySelector(".swlbl").textContent = on ? t.hideSw : t.readSw; swBtn.setAttribute("aria-expanded", String(on));
    });
    return wrap;
  }
  function referralCard(r) {
    var t = T[r.lang] || T[lang], card = el("div", "bubble card referral");
    if (r.message) card.appendChild(el("p", null, r.message));
    if (r.next_step && r.next_step.text) card.appendChild(el("p", "next", r.next_step.text));
    var adv = el("button", "dark tap", t.advocate); adv.type = "button"; adv.addEventListener("click", function () { openSheet("advocate"); }); card.appendChild(adv);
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
    // A Kiswahili answer citing a law whose translations are not loaded yet: load that law's file, then shape again
    var need = swNeeded(r);
    if (need.length) { loadSw(need, function () { try { r = S.shape(E.run(q), "template", false); } catch (e) { } render(r, t); }); return; }
    render(r, t);
  }
  var swLoaded = {};
  function swNeeded(r) {
    var L = (window.SHERIA_DATA || {}).renderings_laws || {}, ids = [];
    if (r.lang !== "sw" || r.kind !== "answer") return ids;
    (r.citations || []).concat(r.next_step && r.next_step.citation ? [r.next_step.citation] : []).forEach(function (c) {
      if (c && L[c.law_id] && !swLoaded[c.law_id] && ids.indexOf(c.law_id) < 0) ids.push(c.law_id); });
    return ids;
  }
  function loadSw(ids, done) {
    var L = window.SHERIA_DATA.renderings_laws, left = ids.length, finished = false;
    var end = function () { if (!finished) { finished = true; done(); } };
    setTimeout(end, 4000); // a slow or missing file never holds the answer back: it shows in English only
    ids.forEach(function (id) {
      var s = document.createElement("script"); s.src = L[id];
      s.onload = s.onerror = function () { swLoaded[id] = true; if (--left === 0) end(); };
      document.head.appendChild(s);
    });
  }
  function render(r, t) {
    var row = r.kind === "answer" && r.answer ? answerCard(r) : referralCard(r);
    // UX-008 (founder, 27 Dec, temporary): "Uliza swali jingine…" until follow-up questions are linked (R-4); then back to "Uliza zaidi kuhusu hili…"
    answered = r.kind === "answer"; $("chat-ask").placeholder = answered ? t.more : t.inputPh;
    $("msgs").appendChild(row);
    // Show the start of the reply, not its end: the person reads it from the top
    row.scrollIntoView({ block: "start" });
  }
  // UX-003 (founder, 28 Dec): the CMA route, from two questions to one date. Every question, date, count, note and next step is
  // the route's own text (engine/route_cma.js); the interface adds only button labels. Reminders are left out (subscriber add-on, after the MVP).
  // Until the API names the route (R-1), the button shows when the answer or its next step cites GN 64/2007 r.10 or Cap. 366 ss.37-45
  function cmaFits(r) {
    return (r.citations || []).filter(function (c) { return c.role === "primary"; }).concat(r.next_step && r.next_step.citation ? [r.next_step.citation] : []).some(function (c) {
      var n = parseInt(c.section_ref, 10);
      return (c.law_id === "tz-gn-2007-64" && n === 10) || (c.law_id === "tz-cap-366" && n >= 37 && n <= 45);
    });
  }
  var CMA_LAWS = ["tz-gn-2007-64", "tz-cap-366"];
  function say(o, key) { return (o && (o[(key || "text") + "_" + lang] || o[(key || "text") + "_en"])) || ""; }
  function openRoute() { chatTop = $("msgs").scrollTop; route = { step: "kind", kind: "", date: "", region: "", help: false, err: "", reply: null }; show("route"); applyLang(); }
  function routeStep(step) { route.step = step; route.err = ""; route.help = false; renderRoute(); }
  function routeBack() {
    if (route.step === "result" && route.kind !== "excluded_service") return routeStep("date");
    if (route.step !== "kind") return routeStep("kind");
    show("chat"); applyLang(); $("msgs").scrollTop = chatTop;
  }
  function countRoute() {
    var asked = route, need = CMA_LAWS.filter(function (id) { return ((window.SHERIA_DATA || {}).renderings_laws || {})[id] && !swLoaded[id]; });
    var run = function () {
      if (route !== asked) return; // the person has left the route while the Kiswahili was loading
      try { route.reply = CMA.deadline({ kind: route.kind, event_date: route.date, region: route.region }); } catch (e) { route.reply = { api_error: { code: "route_not_available" } }; }
      if (route.reply.api_error && route.reply.api_error.code === "invalid_request") { route.err = T[lang].pastDate; route.step = "date"; renderRoute(); return; }
      routeStep("result");
    };
    if (need.length) loadSw(need, run); else run();
  }
  // A small pill that opens and closes a box under it; "open" keeps its state when the language changes
  function fold(box, key, showText, hideText, fill) {
    var inner = el("div", "fulltext"), b = el("button", "readsw tap"); b.type = "button";
    var set = function () { inner.hidden = !route.open[key]; b.textContent = inner.hidden ? showText : hideText; b.setAttribute("aria-expanded", String(!inner.hidden)); };
    fill(inner); set();
    b.addEventListener("click", function () { route.open[key] = !route.open[key]; set(); });
    box.appendChild(b); box.appendChild(inner);
  }
  // The rule's own words behind "Soma kanuni" (UX-007); on a Kiswahili screen the pill inside swaps English and Kiswahili (UX-006)
  function ruleFold(box, key, cites) {
    var t = T[lang], c = cites[0]; if (!c) return;
    var gn = /^GN /.test(c.label), tail = " · " + c.label;
    fold(box, key, (gn ? t.ruleShow : t.secShow) + tail, (gn ? t.ruleHide : t.secHide) + tail, function (inner) {
      var part = el("div", "replies"), has = false;
      cites.forEach(function (x) {
        var sw = lang === "sw" ? x.quote_sw : null; if (sw) has = true;
        part.appendChild(el("blockquote", "quote" + (sw ? " hasw" : ""), x.quote));
        if (sw) part.appendChild(transBox(sw, t));
      });
      part.appendChild(el("p", "status", (lang === "sw" && c.law_title_sw ? c.law_title_sw + " (" + c.law_title_en + ")" : c.law_title_en)));
      if (/^OCR/.test(c.check_status || "")) part.appendChild(el("p", "marker", "⚠ " + t.check));
      inner.appendChild(part);
      if (has) {
        var s = el("button", "readsw tap"); s.type = "button"; s.appendChild(svg("M7 7h11l-3-3M17 17H6l3 3", 14)); s.appendChild(el("span", "swlbl", t.readSw)); s.setAttribute("aria-expanded", "false");
        s.addEventListener("click", function () { var on = part.classList.toggle("showsw"); s.querySelector(".swlbl").textContent = on ? t.hideSw : t.readSw; s.setAttribute("aria-expanded", String(on)); });
        inner.appendChild(s);
      }
    });
  }
  function notesInto(box, r) { (r.advocate_notes || []).forEach(function (n) { box.appendChild(el("p", "amend anote", say(n))); }); }
  function advocateBtn() { var b = el("button", "dark tap", T[lang].advocate); b.type = "button"; b.addEventListener("click", function () { openSheet("advocate"); }); return b; }
  function renderRoute() {
    var t = T[lang], box = $("route"), o = CMA.options(); box.textContent = "";
    route.open = route.open || {};
    if (route.step === "result") routeResult(box, t);
    else {
      box.appendChild(el("p", "stepno", t.stepOf(route.step === "kind" ? 1 : 2)));
      if (route.step === "kind") routeKind(box, o.kind); else routeDate(box, t, o);
    }
    box.scrollTop = 0;
    var h = box.querySelector("[tabindex='-1']"); if (h) h.focus({ preventScroll: true });
  }
  function routeKind(box, q) {
    var h = el("h2", "rq", say(q, "question")); h.tabIndex = -1; box.appendChild(h);
    q.choices.forEach(function (x) {
      var b = el("button", "choice tap" + (route.kind === x.value ? " on" : "")); b.type = "button";
      b.appendChild(el("span", null, say(x, "label"))); b.appendChild(svg("M9 6l6 6-6 6", 18));
      b.addEventListener("click", function () {
        if (route.kind !== x.value) { route.date = ""; route.open = {}; }
        route.kind = x.value;
        if (x.value === "excluded_service") countRoute(); else routeStep("date");
      });
      box.appendChild(b);
    });
  }
  function routeDate(box, t, o) {
    var q = o.event_date[route.kind], D = window.SHERIA_DATA, form = el("form", "rform"); form.noValidate = true;
    var head = el("div", "rlab"), lab = el("label", "rq2", say(q, "question")); lab.htmlFor = "r-date"; lab.tabIndex = -1; head.appendChild(lab);
    var hb = el("button", "help tap"); hb.type = "button"; hb.setAttribute("aria-label", t.help || "Help"); hb.setAttribute("aria-controls", "r-help"); hb.appendChild(el("span", null, "?")); head.appendChild(hb); form.appendChild(head);
    var pop = el("p", "pop", say(q, "help")); pop.id = "r-help"; pop.hidden = !route.help; hb.setAttribute("aria-expanded", String(route.help)); form.appendChild(pop);
    hb.addEventListener("click", function () { route.help = pop.hidden; pop.hidden = !route.help; hb.setAttribute("aria-expanded", String(route.help)); });
    var d = el("input", "rin"); d.type = "date"; d.id = "r-date"; d.max = window.SheriaCma.todayTZ(); d.value = route.date; form.appendChild(d);
    var err = el("p", "rerr", route.err); err.id = "r-err"; err.setAttribute("role", "alert"); err.hidden = !route.err; d.setAttribute("aria-describedby", "r-err"); form.appendChild(err);
    d.addEventListener("input", function () { route.date = d.value; route.err = ""; err.hidden = true; });
    var rl = el("label", "rq2", say(o.region, "question")); rl.htmlFor = "r-region"; form.appendChild(rl);
    var s = el("select", "rin"); s.id = "r-region"; s.appendChild(new Option("—", ""));
    ["mainland", "zanzibar"].forEach(function (k) { ((D.regions || {})[k] || []).forEach(function (n) { s.appendChild(new Option(n, n)); }); });
    s.value = route.region; s.addEventListener("change", function () { route.region = s.value; }); form.appendChild(s);
    var go = el("button", "cta tap", t.count); go.type = "submit"; form.appendChild(go);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); route.date = d.value; route.open = {};
      var bad = !d.value ? t.pickDate : d.value > d.max ? t.pastDate : "";
      if (bad) { route.err = bad; err.textContent = bad; err.hidden = false; d.focus(); return; }
      countRoute();
    });
    box.appendChild(form);
  }
  function routeResult(box, t) {
    var r = route.reply, card = el("div", "bubble card"), next = el("div", "bubble card nextcard"); card.tabIndex = -1;
    box.appendChild(card);
    if (r.api_error) { card.classList.add("referral"); card.appendChild(el("p", null, t.routeOff)); card.appendChild(advocateBtn()); return; }
    var by = function (role) { return r.citations.filter(function (c) { return c.role === role; }); };
    box.appendChild(next);
    if (!r.last_day) { // Zanzibar (C4) and the services the Act leaves out (C6): no date is counted
      card.classList.add("referral"); card.appendChild(el("p", null, say(r.message)));
      ruleFold(card, "law", r.citations); notesInto(card, r);
      next.appendChild(el("p", null, say(r.next_step))); next.appendChild(advocateBtn()); return;
    }
    if (r.status !== "in_time") card.classList.add("late");
    var top = el("div", "rday"); top.appendChild(el("span", "rsmall", r.passed ? t.lastWas : t.lastDay)); top.appendChild(el("span", "rbig", say(r.last_day))); top.appendChild(el("span", "rleft", say(r.summary_short))); card.appendChild(top);
    fold(card, "count", t.how, t.hideHow, function (inner) {
      var ol = el("ol", "rcount"); r.counting.forEach(function (x) { ol.appendChild(el("li", null, say(x))); }); inner.appendChild(ol);
      ruleFold(inner, "r4", by("counting"));
    });
    ruleFold(card, "rule", by("primary")); notesInto(card, r);
    if (r.passed && r.condonation) { next.appendChild(el("p", null, say(r.condonation))); ruleFold(next, "late", [r.condonation.citation]); }
    else {
      next.appendChild(el("p", null, say(r.next_step)));
      var f = r.next_step.form;
      if (f && (f.where_it_goes || f.how_served)) fold(next, "file", t.file, t.hideFile, function (inner) {
        ["where_it_goes", "how_served"].forEach(function (k) { var x = (lang === "sw" && f[k + "_sw"]) || f[k]; if (x) inner.appendChild(el("p", null, x)); });
        inner.appendChild(el("p", "status", f.cite));
      });
    }
    next.appendChild(advocateBtn());
  }
  // One sheet for the advocate notice, the first-use welcome, terms and privacy, about, and "coming soon"
  function openSheet(kind) {
    var t = T[lang], title, body, btn = t.close, build = window.SHERIA_BUILD, ver = (kind === "terms" || kind === "about") && build;
    if (kind === "advocate") { title = t.advocate; body = [t.sheetBody]; }
    else if (kind === "intro") { title = t.introTitle; body = t.introBody; btn = t.start; }
    else if (kind === "terms") { title = t.termsTitle; body = t.termsBody; }
    else if (kind === "about") { title = t.aboutTitle; body = t.aboutBody; }
    else { title = t.soonTitle; body = t.soonBody; }
    closeMenu(); sheetFrom = document.activeElement;
    $("sheet-title").textContent = title; $("sheet-close").textContent = btn;
    var box = $("sheet-body"); box.textContent = "";
    body.forEach(function (p) { box.appendChild(el("p", null, p)); });
    if (ver) box.appendChild(el("p", "small", t.version(build)));
    $("sheet-terms").hidden = kind !== "intro";
    $("sheet").hidden = false; $("sheet-close").focus();
  }
  function closeSheet() { $("sheet").hidden = true; if (sheetFrom && sheetFrom.focus && document.body.contains(sheetFrom)) sheetFrom.focus(); }

  function start() {
    var D = window.SHERIA_DATA;
    try {
      E = window.SheriaEngine.create({ corpus: D.corpus, registry: D.registry, glossary: D.glossary, holidays: D.holidays, forms: D.forms, templates: D.templates });
      // The Kiswahili translations load per law, on demand (issue #60); the shaper reads this object as files arrive
      window.SHERIA_SW = window.SHERIA_SW || {};
      S = window.SheriaShape.makeShaper(D.registry, window.SHERIA_SW);
      if (window.SheriaCma && D.regions && D.forms) CMA = window.SheriaCma.make({ engine: E, regions: D.regions, forms: D.forms.forms, shaper: S });
    } catch (e) { $("loading-text").textContent = T.sw.failed + " / " + T.en.failed; return; }
    document.querySelectorAll(".lang button").forEach(function (b) { b.addEventListener("click", function () { lang = b.getAttribute("data-lang"); applyLang(); }); });
    $("back").addEventListener("click", function () { if (route) { routeBack(); return; } topic = null; show("home"); applyLang(); });
    $("home-form").addEventListener("submit", function (e) { e.preventDefault(); var v = $("home-ask").value; $("home-ask").value = ""; openChat(null); ask(v); });
    $("chat-form").addEventListener("submit", function (e) { e.preventDefault(); var v = $("chat-ask").value; $("chat-ask").value = ""; ask(v); });
    document.querySelectorAll("[data-sheet]").forEach(function (b) { b.addEventListener("click", function () { openSheet(b.getAttribute("data-sheet")); }); });
    document.querySelectorAll("[data-go]").forEach(function (b) { b.addEventListener("click", function () { closeMenu(); if (b.getAttribute("data-go") === "new") newQuestion(); else { topic = null; show("home"); applyLang(); } }); });
    $("menu-btn").addEventListener("click", function () { if ($("drawer").hidden) openMenu(); else closeMenu(); });
    $("drawer").addEventListener("click", function (e) { if (e.target === $("drawer")) closeMenu(); });
    $("priv-help").addEventListener("click", function () { var p = $("priv-pop"); p.hidden = !p.hidden; $("priv-help").setAttribute("aria-expanded", String(!p.hidden)); });
    $("sheet-close").addEventListener("click", closeSheet);
    $("sheet").addEventListener("click", function (e) { if (e.target === $("sheet")) closeSheet(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeSheet(); closeMenu(); } });
    applyLang(); show("home");
    $("loading").hidden = true;
    // Said once, on opening: nothing is stored, so it shows each time the page is opened
    openSheet("intro");
  }
  if (window.SHERIA_DATA && window.SheriaEngine && window.SheriaShape) start();
  else { $("loading-text").textContent = T.sw.failed + " / " + T.en.failed; }
})();
