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
      which: "Swali lako linahusu lipi kati ya haya?", none: "Hakuna kati ya haya", noneSay: "Sawa. Uliza tena kwa maneno mengine: eleza kilichotokea, na unachotaka kujua.",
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
      aboutBody: ["Sheria A.I. ni huduma ya taarifa za kisheria nchini Tanzania, inayotanguliza Kiswahili. Hujibu kwa kutaja kifungu cha sheria kilichotumika, au husema wazi isipoweza kujibu, na kukupa hatua inayofuata. Si wakili wala kampuni ya mawakili."],
      soonTitle: "Sheria Na Kanuni", soonBody: ["Inakuja hivi karibuni: kusoma sheria, kanuni na matangazo kwa jina na kifungu."],
      notSure: "Sina uhakika wa kutosha kujibu hili, kwa hiyo sitabahatisha.",
      showLaw: "Maandishi ya sheria", hideLaw: "Ficha maandishi", official: "Maandishi rasmi ya sheria (Kiingereza)", trans: "Tafsiri ya Kiswahili ya kifungu hiki · Kiswahili translation of this section", transOfficial: "Toleo la Kiswahili la sheria hii · Kiswahili version of this law", officialEn: "Maandishi rasmi (Kiingereza):",
      marriageAge: "Maandishi ya Sheria ya Ndoa niliyonayo huenda hayaonyeshi uamuzi wa mahakama kuhusu umri wa kuoa au kuolewa. Usiyategemee kumuoa au kumwozesha mtu aliye chini ya miaka 18.", amended: "Imerekebishwa", draft: "Maelezo rahisi ni rasimu: yanasubiri ukaguzi wa wakili.", empty: "Andika swali lako kwanza.", tooLong: "Swali ni refu mno: tumia herufi zisizozidi 2,000.",
      sheetBody: "Huduma ya kuongea na wakili haijaanza katika toleo hili la majaribio. Kwa sasa, wasiliana na wakili au msaidizi wa kisheria (paralegal) wa eneo lako.",
      cmaGo: "Hesabu muda wangu wa CMA", cmaTitle: "Muda wa CMA", stepOf: function (n) { return "Hatua " + n + " kati ya 2"; }, count: "Hesabu", pickDate: "Chagua tarehe kwanza.", pastDate: "Chagua tarehe ya leo au iliyopita.",
      lastDay: "Siku ya mwisho kuwasilisha CMA", lastWas: "Siku ya mwisho ilikuwa", nextStep: "Hatua inayofuata", ansFold: "Jibu: ", stepMark: "Rasimu, inasubiri wakili", advice: "Ushauri wa vitendo", basis: "Msingi wa sheria: ", allRule: "Soma kanuni yote", partRule: "Ficha kanuni yote", allSec: "Soma kifungu chote", partSec: "Ficha kifungu chote",
      how: "Jinsi ilivyohesabiwa", hideHow: "Ficha hesabu", file: "Jinsi ya kuiwasilisha", hideFile: "Ficha maelezo", secShow: "Soma kifungu", secHide: "Ficha kifungu",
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
      which: "Which of these is your question about?", none: "None of these", noneSay: "All right. Ask again in other words: say what happened and what you want to know.",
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
      aboutBody: ["Sheria A.I. is a Kiswahili-first legal information service for Tanzania. It answers by citing the section of the law it used, or says plainly when it cannot answer, and gives you a next step. It is not an advocate or a law firm."],
      soonTitle: "Laws And Regulations", soonBody: ["Coming soon: read laws, regulations and notices by title and section."],
      notSure: "I’m not sure enough to answer this, so I won’t guess.",
      showLaw: "The law’s text", hideLaw: "Hide the text", official: "The official text of the law", trans: "Kiswahili translation of this section", transOfficial: "Kiswahili version of this law", officialEn: "Official text:",
      marriageAge: "The text of the Law of Marriage Act I hold may not show court decisions on the age of marriage. Do not rely on it to marry, or marry off, anyone under 18.", amended: "Amended", draft: "The plain explanation is a draft, awaiting an advocate's review.", empty: "Please type your question first.", tooLong: "The question is too long: use at most 2,000 characters.",
      sheetBody: "Talking to an advocate is not available in this test version yet. For now, contact an advocate or a paralegal near you.",
      cmaGo: "Work out my CMA deadline", cmaTitle: "CMA deadline", stepOf: function (n) { return "Step " + n + " of 2"; }, count: "Work it out", pickDate: "Pick a date first.", pastDate: "Pick today's date or an earlier one.",
      lastDay: "Last day to refer to the CMA", lastWas: "The last day was", nextStep: "Next step", ansFold: "Answer: ", stepMark: "Draft, awaiting an advocate", advice: "Practical advice", basis: "Based on: ", allRule: "Read the whole rule", partRule: "Hide the whole rule", allSec: "Read the whole section", partSec: "Hide the whole section",
      how: "How it was counted", hideHow: "Hide the count", file: "How to file it", hideFile: "Hide the details", secShow: "Read the section", secHide: "Hide the section",
      routeOff: "We cannot complete this step reliably from the laws we hold. Please speak to an advocate.",
      close: "OK", failed: "The laws could not be loaded. Close the page and try again.",
      version: function (v) { return "Test version · " + v.laws + " laws · " + v.corpus + " · " + v.built; }
    }
  };
  // UX-010 A1 (founder, 28 Dec): most people have never heard of the CMA, so its first mention in a card opens a short explanation.
  // Settled wording (docs/ux/proposals.md, UX-010 revision 2). Name and work: Cap. 300 ss.12 and 14(1). Filing: GN 64/2007 r.8(1).
  // Address: cma.go.tz/contacts, read 28 Dec 2026: check it again before each publish. To be replaced by the API's own list (R-13)
  var ORG = { CMA: {
    sw: ["Tume ya Usuluhishi na Uamuzi (CMA)", "Inasuluhisha migogoro ya kazi, na waamuzi wake huamua baadhi ya migogoro isiyosuluhishwa.", "Anwani: Jengo la PSSSF, Ghorofa ya 6, Barabara ya Makole, Dodoma.",
      "Unaweza kuwasilisha mgogoro wako katika ofisi ya CMA ya eneo ulipotokea; huhitaji kwenda Dodoma."],
    en: ["Commission for Mediation and Arbitration (CMA)", "It mediates work disputes, and its arbitrators decide some of those that are not settled.", "Address: PSSSF Building, 6th Floor, Makole Road, Dodoma.",
      "You can file your dispute at the CMA office for the area where it arose; you don't need to go to Dodoma."]
  } };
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
  function lawName(a, c, lg, tail) {
    var m = /^(?:Kwa mujibu wa|Under the) (.+), (?:maandishi rasmi yanasema|the official text says):\s*$/.exec(a.lead || "");
    var text = m ? m[1] + tail : a.lead;
    if (c && lg === "sw" && c.law_title_sw && /^draft/.test(c.law_title_sw_status || "") && c.law_title_en && text.indexOf(c.law_title_sw) === 0)
      text = c.law_title_sw + " (" + c.law_title_en + ")" + text.slice(c.law_title_sw.length);
    return text;
  }
  function citeChip(c) { var chip = el("span", "cite"); chip.appendChild(svg("M6 3h9l4 4v14H6zM14 3v5h5", 14)); chip.appendChild(el("span", null, c.label)); return chip; }
  function saysLine(a, c, lg, t) {
    var b = el("div", "says");
    if (c) b.appendChild(citeChip(c));
    b.appendChild(el("p", null, lawName(a, c, lg, ", " + t.says)));
    return b;
  }
  // Puts text in a box; the first "CMA" of a card ("seen" is shared by the card's texts) becomes a word to tap, with its explanation below
  function explained(box, text, lg, seen) {
    var i = seen.done ? -1 : text.search(/\bCMA\b/);
    if (i < 0) { box.appendChild(el("span", null, text)); return null; }
    seen.done = true;
    var b = el("button", "term", "CMA"), pop = el("div", "pop org"); b.type = "button"; b.setAttribute("aria-expanded", "false"); pop.hidden = true;
    ORG.CMA[lg].forEach(function (x, n) { pop.appendChild(el(n ? "p" : "b", null, x)); });
    b.addEventListener("click", function () { pop.hidden = !pop.hidden; b.setAttribute("aria-expanded", String(!pop.hidden)); });
    box.appendChild(el("span", null, text.slice(0, i))); box.appendChild(b); box.appendChild(el("span", null, text.slice(i + 3)));
    return pop;
  }
  function para(box, cls, text, lg, seen) { var p = el("p", cls), pop = explained(p, text, lg, seen); box.appendChild(p); if (pop) box.appendChild(pop); }
  // A full-width row that opens and closes what is under it
  var DOWN = "M6 9l6 6 6-6";
  function foldRow(cls, change) {
    var b = el("button", "fold tap " + cls), x = el("span", "grow"); b.type = "button"; b.appendChild(x); b.appendChild(svg(DOWN, 20));
    var set = function (on) { b.setAttribute("aria-expanded", String(on)); change(on); };
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    return { row: b, label: x, set: set };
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
    // UX-010 (founder, 28 Dec): where a checked plain explanation exists (answer.guide), it comes first and the law is one closed row.
    // Everywhere else the former format stays: the law's own words in view (A5)
    var g = a.guide || null, lg = r.lang === "en" ? "en" : "sw", seen = {}, tx = function (p) { return p["text_" + lg] || p.text_en; };
    if (g) {
      if (g.direct) para(card, "direct", tx(g.direct), lg, seen);
      para(card, g.direct ? "plain" : "meaning", tx(g.meaning), lg, seen);
      if (g.awaiting_advocate) card.appendChild(el("p", "draftmark", t.stepMark));
    } else if (a.plain && a.plain.text) card.appendChild(el("p", "plain", a.plain.text));
    var primary = r.citations.filter(function (c) { return c.role === "primary"; })[0];
    var law = card;   // where the law's text goes: straight into the card, or into the closed row
    if (g) {
      law = el("div", "fulltext lawbox");
      var lf = foldRow("lawrow", function (on) { law.hidden = !on; });
      if (primary) lf.label.appendChild(citeChip(primary)); lf.label.appendChild(el("b", null, lawName(a, primary, r.lang, "")));
      card.appendChild(lf.row); card.appendChild(law); lf.set(false);
    } else card.appendChild(saysLine(a, primary, r.lang, t));
    // Check notes about the source (OCR) sit behind "Kifungu chote", with a short marker here; other badges stay in view
    var notes = (a.badges || []).filter(function (b) { return OCR.test(b); }), shown = (a.badges || []).filter(function (b) { return !OCR.test(b); });
    if (notes.length) law.appendChild(el("p", "marker", "⚠ " + t.check));
    // UX-006 (founder, 27 Dec): one version of the law on screen at a time. The official English shows first; on a Kiswahili screen
    // "Soma kwa Kiswahili" swaps it for the Kiswahili translation (quote, full section, next step's rule), and "Soma kwa Kiingereza"
    // swaps back. English text that has a translation carries the class "hasw"; the citation line stays in view in both states.
    var sw = r.lang === "sw" ? a.quote_sw : null;
    var part = el("div", "fulltext"); part.appendChild(el("blockquote", "quote" + (sw ? " hasw" : ""), a.quote));
    var swBtn = null;
    if (sw) part.appendChild(transBox(sw, t));
    law.appendChild(part);
    // Issue #67: the button is offered when any part (the quote, the full section or the next step's rule) has Kiswahili
    var nsw0 = r.lang === "sw" && r.next_step.quote_sw && r.next_step.quote && r.next_step.quote.trim() !== (a.quote || "").trim();
    if (sw || (r.lang === "sw" && a.full_text_sw && a.full_text && a.full_text !== a.quote) || nsw0 || (r.lang === "sw" && (r.amendments || []).some(function (m) { return m.quote_sw; }))) {
      swBtn = el("button", "readsw tap"); swBtn.type = "button"; swBtn.appendChild(svg("M7 7h11l-3-3M17 17H6l3 3", 14)); swBtn.appendChild(el("span", "swlbl", t.readSw)); // UX-002 A3: small centred pill (founder, 27 Dec)
      swBtn.setAttribute("aria-expanded", "false");
      law.appendChild(swBtn);
    }
    // Issue 86: ss.13, 17, 38 and 148 of Cap. 29 rest on a marriage age that court decisions may have changed: the warning is always in view
    if (r.citations.concat(r.next_step && r.next_step.citation ? [r.next_step.citation] : []).some(function (c) { return c.law_id === "tz-cap-29" && ["13", "17", "38", "148"].indexOf(String(c.section_ref)) >= 0; })) card.appendChild(el("p", "amend", t.marriageAge));
    // Amendment warnings stay in view: they change what the law says
    (r.amendments || []).forEach(function (m) { card.appendChild(el("p", "amend", t.amended + ": " + String(m.warning || m.label).replace(/^(Onyo|Warning):\s*/i, "")));
      // The amending law's own words stand beside the older text, never apart from it (with a guide, both are in the law's row; the warning stays in view): s.41 alone still says "not less than twelve months" (28 Dec)
      if (m.quote) {
        var q = el("div", "amendlaw"), qsw = r.lang === "sw" ? m.quote_sw : null; q.appendChild(el("p", "amendref", m.label));
        q.appendChild(el("blockquote", "quote" + (qsw ? " hasw" : ""), m.quote)); if (qsw) q.appendChild(transBox(qsw, t));
        law.appendChild(q);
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
      law.appendChild(full);
    }
    var btns = el("div", "btns");
    if (full) {
      var rule = primary && /^GN /.test(primary.label), more = !g ? t.law : rule ? t.allRule : t.allSec, less = !g ? t.lessLaw : rule ? t.partRule : t.partSec;
      if (g && !hasFull) full.hidden = false;   // the part shown is the whole section: only its source line is left, so no button
      else {
        var tog = el("button", g ? "readsw tap" : "ghost tap", more); tog.type = "button"; tog.setAttribute("aria-expanded", "false");
        tog.addEventListener("click", function () { full.hidden = !full.hidden; if (g) part.hidden = !full.hidden; tog.textContent = full.hidden ? more : less; tog.setAttribute("aria-expanded", String(!full.hidden)); });
        if (g) law.appendChild(tog); else { btns.appendChild(tog); card.appendChild(btns); }
      }
    }
    // UX-010 A6 (founder, 28 Dec): a new question is the last thing offered, after the next step
    var last = el("div", "btns lastq"), again = el("button", "outline tap", t.again); again.type = "button"; again.addEventListener("click", newQuestion); last.appendChild(again);
    var wrap = el("div", "replies");
    var row = botRow(card); wrap.appendChild(row);
    // The next step is its own short card under the answer
    // UX-007 (founder, 27 Dec): the sentence names its rule and ends there; "Soma kanuni · <label>" opens the rule's words,
    // which the UX-006 language button swaps like the quote. No law text sits inside the sentence
    var nlab = r.next_step.citation && r.next_step.citation.label;
    var next = el("div", "bubble card nextcard");
    var sentence = r.next_step.text.replace(/:\s*$/, nq && nlab ? " (" + nlab + ")." : "."), nseen = {};
    if (g && g.steps && g.steps.length) guideSteps(wrap, row, next, g, r, t, lg, tx, sentence, nseen);
    else para(next, null, sentence, lg, nseen);
    if (nq && !g) {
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
    wrap.appendChild(botRow(next)); wrap.appendChild(last);
    if (swBtn) swBtn.addEventListener("click", function () {
      var on = wrap.classList.toggle("showsw"); swBtn.querySelector(".swlbl").textContent = on ? t.hideSw : t.readSw; swBtn.setAttribute("aria-expanded", String(on));
    });
    return wrap;
  }
  // UX-010 A2: "Hatua inayofuata" opens the steps, and the answer above folds to one line so the steps have the screen
  function guideSteps(wrap, row, next, g, r, t, lg, tx, sentence, seen) {
    var steps = el("div", "fulltext stepbox"), ol = el("ol", "steps"), labels = [], mini = el("button", "fold mini tap"); mini.type = "button";
    mini.appendChild(el("span", "grow", t.ansFold + tx(g.direct || g.meaning))); mini.appendChild(svg(DOWN, 20)); mini.setAttribute("aria-expanded", "false"); wrap.appendChild(mini);
    var f = foldRow("", function (on) { steps.hidden = !on; row.hidden = on; mini.hidden = !on; });
    f.label.textContent = t.nextStep; next.appendChild(f.row);
    f.row.addEventListener("click", function () { wrap.scrollIntoView({ block: "nearest" }); });
    mini.addEventListener("click", function () { f.set(false); row.scrollIntoView({ block: "nearest" }); f.row.focus({ preventScroll: true }); });
    if (g.awaiting_advocate) steps.appendChild(el("p", "draftmark", t.stepMark));
    g.steps.forEach(function (x) {
      var li = el("li"); if (x.advice) li.appendChild(el("span", "adv", t.advice));
      var pop = explained(li, tx(x), lg, seen); if (pop) li.appendChild(pop); ol.appendChild(li);
      x.basis.forEach(function (b) { if (labels.indexOf(b.label) < 0) labels.push(b.label); });
    });
    steps.appendChild(ol);
    if (labels.length) steps.appendChild(el("p", "status", t.basis + labels.join(", ")));
    // Where the next step only names someone to speak to, that advice stays, as the last line
    if (!r.next_step.citation) steps.appendChild(el("p", "steplast", sentence.replace(/^(?:Hatua inayofuata|Next step):\s*(.)/, function (_, c) { return c.toUpperCase(); })));
    next.appendChild(steps); f.set(false);
  }
  function referralCard(r) {
    var t = T[r.lang] || T[lang], card = el("div", "bubble card referral");
    // The self-harm messages (empty next step): one step to a line, easier to follow in distress
    if (r.message) (r.next_step && r.next_step.text === "" ? r.message.split(/(?<=\.)\s+/) : [r.message]).forEach(function (s) { card.appendChild(el("p", null, s)); });
    if (r.next_step && r.next_step.text) card.appendChild(el("p", "next", r.next_step.text));
    var adv = el("button", "dark tap", t.advocate); adv.type = "button"; adv.addEventListener("click", function () { openSheet("advocate"); });
    // Someone who may harm themselves is not offered an advocate: the engine leaves the legal next step empty on purpose
    if (!r.next_step || r.next_step.text !== "") card.appendChild(adv);
    return botRow(card);
  }
  // The founder's choice (29 Dec): two or three topics fit almost equally, so the person says which is meant. Buttons stay, so another can be opened
  function choiceCard(r, q, t) {
    var card = el("div", "bubble card"), list = el("div", "picks"), h = el("p", "direct", t.which); card.appendChild(h);
    list.setAttribute("role", "group"); list.setAttribute("aria-label", t.which);
    var add = function (text, cls, go) { var b = el("button", "pick tap" + cls, text); b.type = "button"; b.addEventListener("click", function () { $("msgs").appendChild(el("div", "user rise", text)); go(); }); list.appendChild(b); };
    r.choices.forEach(function (c) { add(c["text_" + (r.lang === "en" ? "en" : "sw")], "", function () { ask(q, c.choice); }); });
    add(t.none, " none", function () {
      var no = el("div", "bubble card referral"), adv = el("button", "dark tap", t.advocate); no.appendChild(el("p", null, t.noneSay));
      adv.type = "button"; adv.addEventListener("click", function () { openSheet("advocate"); }); no.appendChild(adv);
      var row = botRow(no); $("msgs").appendChild(row); row.scrollIntoView({ block: "nearest" }); $("chat-ask").focus({ preventScroll: true });
    });
    card.appendChild(list); return botRow(card);
  }
  function ask(q, choice) {
    q = (q || "").trim();
    var t = T[lang];
    if (!q) { $("msgs").appendChild(botRow(el("div", "bubble", t.empty))); scrollEnd(); return; }
    if (q.length > 2000) { $("msgs").appendChild(botRow(el("div", "bubble", t.tooLong))); scrollEnd(); return; }
    var chips = $("chips"); if (chips) chips.remove();
    if (!choice) $("msgs").appendChild(el("div", "user rise", q));
    var r, opts = choice ? { use: { id: "choice", section: choice } } : undefined;
    try { r = S.shape(E.run(q, opts), "template", false); } catch (e) { r = { kind: "referral", lang: lang, message: t.failed, next_step: null }; }
    // A weak sign that life has become too heavy: one calm line above the answer or the choice, shown once and never stored
    var line = !choice && E.care ? E.care(q, r.lang) : null, careRow = line ? botRow(el("div", "bubble care", line)) : null;
    if (careRow) $("msgs").appendChild(careRow);
    if (r.choices) { var pickRow = choiceCard(r, q, T[r.lang] || t); $("msgs").appendChild(pickRow); (careRow || pickRow).scrollIntoView({ block: careRow ? "start" : "nearest" }); return; }
    // A Kiswahili answer citing a law whose translations are not loaded yet: load that law's file, then shape again
    var need = swNeeded(r);
    if (need.length) { loadSw(need, function () { try { r = S.shape(E.run(q, opts), "template", false); } catch (e) { } render(r, t, careRow); }); return; }
    render(r, t, careRow);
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
  function render(r, t, first) {
    var row = r.kind === "answer" && r.answer ? answerCard(r) : referralCard(r);
    // UX-008 (founder, 27 Dec, temporary): "Uliza swali jingine…" until follow-up questions are linked (R-4); then back to "Uliza zaidi kuhusu hili…"
    answered = r.kind === "answer"; $("chat-ask").placeholder = answered ? t.more : t.inputPh;
    $("msgs").appendChild(row);
    // Show the start of the reply, not its end: the person reads it from the top
    (first || row).scrollIntoView({ block: "start" });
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
    else next.appendChild(el("p", null, say(r.next_step)));
    // UX-009 (founder, 28 Dec): the route's own numbered steps for filing CMA F.1, on the late screen too, which also needs that form
    var f = r.next_step && r.next_step.form;
    if (f && ((f.filing_steps || []).length || f.where_it_goes || f.how_served)) {
      if (r.passed && r.condonation) next.appendChild(el("p", null, say(r.next_step)));
      fold(next, "file", t.file, t.hideFile, function (inner) {
        if ((f.filing_steps || []).length) {
          var ol = el("ol", "steps"); f.filing_steps.forEach(function (x) { ol.appendChild(el("li", null, say(x))); }); inner.appendChild(ol);
          ruleFold(inner, "r12", (r.next_step.citations || []).filter(function (c) { return c.role === "filing"; })); return;
        }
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
      S = window.SheriaShape.makeShaper(D.registry, window.SHERIA_SW, D.guides);
      if (window.SheriaCma && D.regions && D.forms) CMA = window.SheriaCma.make({ engine: E, regions: D.regions, forms: D.forms.forms, shaper: S });
    } catch (e) { $("loading-text").textContent = T.sw.failed + " / " + T.en.failed; return; }
    // The learned matcher gets ready in short slices, so the page stays responsive while someone reads or types
    setTimeout(function slice() { if (E.prepare && !E.prepare(12)) setTimeout(slice, 30); }, 800);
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
