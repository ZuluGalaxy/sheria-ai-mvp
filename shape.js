// The public reply shape of /v1/ask (docs/api_contract.md, "Ask"), shared by the API worker (engine/worker.js) and the
// public MVP web app (ui/), so both turn the engine's trace into the same reply. Plain JavaScript: Node require() or a browser
// <script> (window.SheriaShape). makeShaper(registry, renderings) takes the registry's records (data-registry) and,
// optionally, the checked Kiswahili renderings (eval/check_translations.js, check().ok): display-only, never cited.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SheriaShape = factory();
}(typeof self !== "undefined" ? self : this, function () {
  const API_VERSION = "1.0";
  function makeShaper(registry, renderings, guides) {
    const REG = new Map(registry.map(r => [r.law_id, r])), SW = renderings || {}, GUIDES = guides || {};
    // The plain meaning and steps for a cited section (routes/guides.json, only those passed by eval/check_guides.js): display-only.
    // A guide for one subsection is given only when that subsection is the one quoted
    function guide(rec, quote) {
      const m = /^\((\w+)\)/.exec(String(quote || "").trim()), sub = m ? m[1] : "1";
      const g = (GUIDES[rec.law_id + "|" + rec.section_ref] || []).find(x => !x.for.subs || x.for.subs.includes(sub));
      if (!g) return null;
      const basis = p => p.basis.map(k => { const [l, r] = k.split("|"); return { law_id: l, section_ref: r, label: label(l, r) }; });
      const part = p => ({ text_sw: p.sw, text_en: p.en, basis: basis(p), advice: !!p.advice });
      return { id: g.id, meaning: part(g.meaning), steps: g.steps.map(part), review: g.review, awaiting_advocate: !!g.advocate_check && g.review !== "advocate_ok" && g.review !== "cross_checked" };
    }
    // One lettered paragraph, "(b) …": its Kiswahili line, only when that letter starts one line in each language and the lines break alike
    function paragraph(e, en) {
      const m = /^(\([a-z]+\)) [^\n]+$/.exec(en); if (!m) return null;
      const lines = t => t.split("\n").map(x => x.trim()).filter(x => x.startsWith(m[1]));
      const hits = e.subs.filter(s => lines(s.en).includes(en)); if (hits.length !== 1) return null;
      if (hits[0].en.trim().split("\n").length !== hits[0].sw.trim().split("\n").length) return null; // lines break differently: no certain match
      const sw = lines(hits[0].sw); return lines(hits[0].en).length === 1 && sw.length === 1 ? sw[0] : null;
    }
    // The unofficial Kiswahili of exactly the English shown: one subsection, one lettered paragraph, or the whole section. Null when there is none.
    function rendering(rec, english) {
      const e = rec && SW[rec.law_id + "|" + rec.section_ref], en = String(english || "").trim();
      if (!e || !en) return null;
      const sub = e.subs.find(s => s.en.trim() === en);
      const text = sub ? sub.sw : e.subs.map(s => s.en).join("\n").trim() === en ? e.subs.map(s => s.sw).join("\n") : paragraph(e, en);
      return text ? { text, heading: e.heading_sw, status: e.status || "unofficial_translation", review: e.review, source: e.source || "" } : null;
    }
    const KIND = { answered: "answer", refer_no_citable_source: "referral", refer_not_loaded: "referral", blocked_citation_check: "referral",
      refuse_unknown_authority: "refusal" };

    // A short label a person can read: "Cap. 366 s.42", "GN 64/2007 r.10", "Cap. 33, O.XXI r.37", "GN 42/2007, Schedule 5 para. 6"
    function label(lawId, ref) {
      const reg = REG.get(lawId) || {};
      const gn = /^tz-gn-(\d{4})-(\d+)$/.exec(lawId), act = /^tz-act-(\d{4})-(\d+)$/.exec(lawId);
      const law = reg.cap ? `Cap. ${reg.cap}` : gn ? `GN ${gn[2]}/${gn[1]}` : act ? `Act ${act[2]}/${act[1]}` : lawId;
      const order = /^O\.([IVXLC]+)-r\.(\w+)$/.exec(ref), sch = /^Sch(?:-(\w+))?(?:-(\w+))?$/.exec(ref);
      const part = /^Sch-P([IVX]+)-(\w+)$/.exec(ref); // Cap. 89: one Schedule in Parts
      if (part) return `${law}, Schedule, Part ${part[1]} item ${part[2]}`;
      if (order) return `${law}, O.${order[1]} r.${order[2]}`;
      if (sch) return `${law}, Schedule${sch[1] ? " " + sch[1] : ""}${sch[2] ? " para. " + sch[2] : ""}`;
      return `${law} ${gn ? "r." : "s."}${ref}`;
    }

    function citation(rec, role, extra) {
      const reg = REG.get(rec.law_id) || {};
      return Object.assign({ law_id: rec.law_id, section_ref: rec.section_ref, label: label(rec.law_id, rec.section_ref), role,
        law_title_en: reg.title_en || rec.title_en || "", law_title_sw: reg.title_sw || "", law_title_sw_status: reg.title_sw_status || "",
        heading: rec.heading || "", text_status: rec.text_status, version: rec.version || "", source_file: rec.source_file || "",
        page: rec.page == null ? null : rec.page, check_status: rec.check_status || "" }, extra || {});
    }

    // The engine's trace, reduced to the public shape (docs/api_contract.md, "Ask")
    function shape(t, mode, trace) {
      const out = { api_version: API_VERSION, lang: t.lang, outcome: t.outcome, kind: KIND[t.outcome] || "referral", mode,
        answer: null, message: null, citations: [], amendments: [], next_step: null, ai: null, choices: null };
      if (t.outcome === "answered" && t.card) {
        const c = t.card;
        const plain = c.ai ? { text: c.ai.text, source: "ai", status: "model wording, checked by code; not reviewed by an advocate" }
          : c.explainer ? { text: c.explainer.text, source: "explainer", status: c.explainer.status } : null;
        out.answer = { lead: c.lead, quote: c.quote, full_text: c.full, plain, badges: c.badges || [],
          quote_sw: rendering(c.primary, c.quote), full_text_sw: rendering(c.primary, c.full), guide: guide(c.primary, c.quote) };
        out.citations.push(citation(c.primary, "primary"));
        (c.amendments || []).forEach(a => {
          out.citations.push(citation(a.rec, "amendment"));
          out.amendments.push({ law_id: a.rec.law_id, section_ref: a.rec.section_ref, label: label(a.rec.law_id, a.rec.section_ref),
            what: a.what || "", mapping: a.mapping || "", warning: a.warning, quote: a.rec.text, quote_sw: rendering(a.rec, a.rec.text) });
        });
        const n = c.next || {};
        if (n.rec) out.citations.push(citation(n.rec, "next_step", { quote: n.quote || "" }));
        // The page shows "Next step:" before the engine's text; a referral's text already starts with it
        out.next_step = { text: (t.lang === "sw" ? "Hatua inayofuata: " : "Next step: ") + (n.text || ""), quote: n.quote || null, quote_sw: n.rec ? rendering(n.rec, n.quote) : null, citation: n.rec ? { law_id: n.rec.law_id, section_ref: n.rec.section_ref, label: label(n.rec.law_id, n.rec.section_ref) } : null };
        // Only what the engine's citation check passed is returned
        // and each section once, under its first role (the main quote can also be the next step's rule)
        const passed = new Set((t.citations || []).map(([l, r]) => l + "|" + r)), seen = new Set();
        out.citations = out.citations.filter(x => { const k = x.law_id + "|" + x.section_ref; if (!passed.has(k) || seen.has(k)) return false; seen.add(k); return true; });
      } else {
        out.message = t.text || "";
        out.next_step = { text: t.next || "", quote: null, citation: null };
      }
      // Two sections scored almost the same: the screen asks which one is meant, and sends the pick back (never in AI mode, where the model chooses)
      if (mode !== "ai" && t.outcome === "answered" && t.choices) out.choices = t.choices.map(c => { const [l, r] = c.section.split("|"); return { choice: c.section, law_id: l, section_ref: r, label: label(l, r), text_sw: c.sw, text_en: c.en }; });
      if (t.ai) {
        const a = t.ai.answer || {}, u = t.ai.understand || {};
        out.ai = { understand_used: !u.error, answer_used: a.used === true && a.primary !== "none",
          fallback: u.error || a.error ? "model not reached: template answer" : a.used === false ? "model wording failed the checks: template answer"
            : a.skipped ? "decided in code: " + a.skipped : a.primary === "none" ? "model found no section that fits: referred" : null,
          model: a.model || u.model || null };
      }
      if (trace) out.trace = { stages: t.stages, retrieved: (t.retrieved || []).map(([l, r, s, score]) => ({ law_id: l, section_ref: r, text_status: s, score })), problems: t.problems || [] };
      return out;
    }
    return { API_VERSION, KIND, label, citation, rendering, shape };
  }
  return { API_VERSION, makeShaper };
}));
