// J2 · the CMA route (docs/api_contract.md, section 4), shared by the API worker (engine/worker.js) and the public web app
// (ui/build.js copies this file unchanged), so both give the same deadline and the same words: there is one route, not a copy.
// Plain JavaScript: Node require() or a browser <script> (window.SheriaCma).
//   make({ engine, regions, forms, shaper }) -> { deadline({ kind, event_date, today, region }), options(), and the shared helpers }
// deadline() returns the reply of POST /v1/routes/cma-deadline, or { api_error: { code, detail } }. It makes no network call.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SheriaCma = factory();
}(typeof self !== "undefined" ? self : this, function () {
  const API_VERSION = "1.0";
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  // Today in Tanzania (UTC+3), unless the caller gives a date (for tests)
  const todayTZ = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);

  const SW_DAYS = ["Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"];
  const SW_MONTHS = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
  const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const fmt = (s, lang) => { const d = new Date(s + "T00:00:00Z"), w = d.getUTCDay(), m = d.getUTCMonth();
    return lang === "sw" ? `${SW_DAYS[w]}, ${d.getUTCDate()} ${SW_MONTHS[m]} ${d.getUTCFullYear()}` : `${EN_DAYS[w]} ${d.getUTCDate()} ${EN_MONTHS[m]} ${d.getUTCFullYear()}`; };
  const dateOut = s => ({ date: s, text_sw: fmt(s, "sw"), text_en: fmt(s, "en") });
  const addDays = (s, n) => new Date(new Date(s + "T00:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
  const bad = detail => ({ api_error: { code: "invalid_request", detail } });
  const unavailable = detail => ({ api_error: { code: "route_not_available", detail } });
  const oneOf = (v, list, name) => list.includes(v) ? null : `${name} must be one of: ${list.join(", ")}`;
  const NOTE = { status: "awaiting advocate confirmation" };
  const ch = (qsw, qen, list) => ({ question_sw: qsw, question_en: qen, choices: list.map(([value, sw, en, status]) => Object.assign({ value, label_sw: sw, label_en: en }, status ? { status } : {})) });

  function make({ engine: E, regions: REGIONS, forms: FORMS, shaper }) {
    const form = id => FORMS.find(f => f.id === id) || null;
    // A provision quoted by a route step: q = { rec, ref: "13(4)" or "36(2)(a)", text }, with its checked Kiswahili when there is one
    function stepCitation(q, role) {
      const suffix = String(q.ref).startsWith(q.rec.section_ref) ? String(q.ref).slice(q.rec.section_ref.length) : "";
      const sw = shaper.rendering ? shaper.rendering(q.rec, q.text) : null;
      return shaper.citation(q.rec, role || "basis", Object.assign({ label: shaper.label(q.rec.law_id, q.rec.section_ref) + suffix, quote: q.text }, sw ? { quote_sw: sw } : {}));
    }
    const formOut = f => f && { id: f.id, title_sw: f.title_sw || "", title_en: f.title_en || "", title_sw_status: f.title_sw_status || "", cite: f.cite || "",
      where_it_goes: f.where_it_goes || "", how_served: f.how_served || "", where_it_goes_sw: f.where_it_goes_sw || "", how_served_sw: f.how_served_sw || "",
      form_sw_status: f.form_sw_status || "", filing_steps: f.filing_steps || [], filing_steps_status: f.filing_steps_status || "", source_file: f.source_file || "" };

    // F-015 · The CMA refuses a referral with no proof of service (GN 64/2007 r.12(2)(b) and (3)). The last filing step says so, with
    // both provisions quoted, only while r.12 reads that way; otherwise the steps stand on the form alone
    function filing(f) {
      const out = formOut(f), r12 = E.byKey("tz-gn-2007-64", "12"); if (!out || !out.filing_steps.length || !r12) return { form: out, citations: [] };
      const proof = (/^\(b\) attach .*proof.* served on the other parties.*$/m.exec(r12.text) || [])[0], refuse = E.subsections(r12.text).find(s => /shall refuse to accept a referral document until/.test(s.text));
      if (!proof || !refuse) return { form: out, citations: [] };
      out.filing_steps = out.filing_steps.map((s, i, a) => i < a.length - 1 ? s : { text_sw: s.text_sw + " CMA haitapokea fomu hadi ufanye hivyo.", text_en: s.text_en + " The CMA will not accept the form until you do." });
      return { form: out, citations: [stepCitation({ rec: r12, ref: "12(2)(b)", text: proof }, "filing"), stepCitation({ rec: r12, ref: "12(3)", text: refuse.text.trim() }, "filing")] };
    }

    // R-9 · Cap. 366 s.2(1) leaves these services out of the Act, so no date is counted. s.2(3) keeps ss.5, 6 and 7 for them
    function notCovered(base) {
      const s2 = E.byKey("tz-cap-366", "2"); if (!s2) return unavailable("Cap. 366 s.2 is not loaded");
      const subs = E.subsections(s2.text), s1 = subs[0], s3 = subs.find(s => /sections 5, 6 and 7 shall apply/.test(s.text));
      if (!s3 || !/shall not apply to members/.test(s1.text) || !["Defence Forces", "Police Force", "Prisons Service", "National Service", "Fire and Rescue Force", "Immigration Services"].every(x => s1.text.includes(x)))
        return unavailable("Cap. 366 s.2 no longer reads as this route expects");
      return { ...base, status: "not_covered",
        citations: [stepCitation({ rec: s2, ref: "2(1)", text: s1.text }, "primary"), stepCitation({ rec: s2, ref: "2(3)", text: s3.text }, "exception")],
        message: { text_sw: "Sheria ya Ajira na Mahusiano Kazini haiwahusu watumishi wa jeshi, polisi, magereza, JKT, zimamoto na uokoaji, na uhamiaji, isipokuwa vifungu vya 5, 6 na 7. Kwa hiyo hatuwezi kuhesabu muda wa CMA kwa ajili yako.",
                   text_en: "The Employment and Labour Relations Act does not cover members of the army, police, prisons, National Service, fire and rescue, and immigration services, except for sections 5, 6 and 7. So we cannot count a CMA deadline for you." },
        next_step: { text_sw: "Hatua inayofuata: ongea na wakili haraka iwezekanavyo. Utaratibu wako unaweza kuwa na muda wake.",
                     text_en: "Next step: speak to an advocate as soon as you can. Your own procedure may have its own time limit." },
        advocate_notes: [{ ...NOTE, text_sw: "Maneno haya, na mahali pa kupeleka mgogoro wa watumishi hawa, vinasubiri uthibitisho wa wakili.",
                           text_en: "This wording, and where members of these services take a dispute, wait for the advocate to confirm." }] };
    }

    // J2 · CMA referral deadline (GN 64/2007 r.10, counted under r.4; condonation under r.11 with CMA F.2)
    function cmaRoute({ kind, event_date, today, region }) {
      kind = kind || "termination"; today = today || todayTZ();
      const e = oneOf(kind, ["termination", "other", "excluded_service"], "kind") || (kind !== "excluded_service" && !ISO.test(event_date || "") && "event_date must be a date, YYYY-MM-DD") || (!ISO.test(today) && "today must be a date, YYYY-MM-DD");
      if (e) return bad(e);
      const base = { api_version: API_VERSION, route: "cma", kind, today };
      // The Act applies in Mainland Tanzania only (Cap. 366 s.2(1)): a Zanzibar dispute is referred, not counted
      if (region && (REGIONS.zanzibar || []).includes(region)) {
        const s2 = E.byKey("tz-cap-366", "2"); if (!s2) return unavailable("Cap. 366 s.2 is not loaded");
        const q = { rec: s2, ref: "2(1)", text: E.subsections(s2.text)[0].text };
        return { ...base, status: "referred_zanzibar", citations: [stepCitation(q, "primary")],
          message: { text_sw: "Sheria ya Ajira na Mahusiano Kazini inatumika Tanzania Bara tu. Zanzibar ina sheria zake za kazi, ambazo hazijaingizwa hapa, kwa hiyo hatuwezi kuhesabu muda wako.",
                     text_en: "The Employment and Labour Relations Act applies in Mainland Tanzania only. Zanzibar has its own labour laws, which are not loaded here, so we cannot count your deadline." },
          next_step: { text_sw: "Hatua inayofuata: ongea na afisa kazi wa Zanzibar, chama chako cha wafanyakazi au wakili, haraka iwezekanavyo.",
                       text_en: "Next step: speak to a labour officer in Zanzibar, your trade union or an advocate as soon as you can." } };
      }
      if (region && !(REGIONS.mainland || []).includes(region)) return bad("region is not a region of Tanzania (see GET /v1/routes)");
      if (kind === "excluded_service") return notCovered(base);
      const r = E.cmaDeadline({ kind, eventDate: event_date, today });
      if (r.error) return /date/.test(r.error) ? bad(r.error) : unavailable(r.error);
      const r10 = { rec: r.rule.rec, ref: "10(" + r.rule.sub + ")", text: r.rule.quote }, r4 = { rec: r.counting.rec, ref: "4", text: r.counting.quote };
      const status = r.passed ? "passed" : r.daysLeft === 0 ? "last_day" : "in_time";
      const n = Math.abs(r.daysLeft), file = filing(form("CMA F.1"));
      const out = { ...base, status, event_date: dateOut(r.start), period_days: r.period, last_day: dateOut(r.last), days_left: r.daysLeft, passed: r.passed,
        summary: r.passed ? { text_sw: `Muda wa kuwasilisha ulimalizika ${fmt(r.last, "sw")}, siku ${-r.daysLeft} zilizopita.`, text_en: `The time to refer ended on ${fmt(r.last, "en")}, ${-r.daysLeft} day${r.daysLeft === -1 ? "" : "s"} ago.` }
          : r.daysLeft === 0 ? { text_sw: "Leo ni siku ya mwisho.", text_en: "Today is the last day." }
          : { text_sw: `${n === 1 ? "Imebaki" : "Zimebaki"} siku ${r.daysLeft}.`, text_en: `${r.daysLeft} day${r.daysLeft === 1 ? "" : "s"} left.` },
        // R-8: one short line that does not repeat the date shown above it
        summary_short: r.passed ? { text_sw: `${n === 1 ? "Imepita" : "Zimepita"} siku ${n}.`, text_en: `${n} day${n === 1 ? "" : "s"} ago.` }
          : r.daysLeft === 0 ? { text_sw: "Leo ni siku ya mwisho.", text_en: "Today is the last day." }
          : { text_sw: `${n === 1 ? "Imebaki" : "Zimebaki"} siku ${n}.`, text_en: `${n} day${n === 1 ? "" : "s"} left.` },
        counting: [{ text_sw: `Siku ya tukio: ${fmt(r.start, "sw")}. Siku hii haihesabiwi (kanuni 4(1)).`, text_en: `Event: ${fmt(r.start, "en")}. This day is not counted (r.4(1)).` },
                   { text_sw: `+ siku ${r.period} → ${fmt(r.rawLast, "sw")}`, text_en: `+ ${r.period} days → ${fmt(r.rawLast, "en")}` }]
          .concat(r.skipped.map(s => ({ text_sw: `${fmt(s.date, "sw")}: ${s.why.sw} → haihesabiwi kama siku ya mwisho (kanuni 4(2))`,
                                         text_en: `${fmt(s.date, "en")}: ${s.why.en} → not counted as the last day (r.4(2))` }))),
        citations: [stepCitation(r10, "primary"), stepCitation(r4, "counting"), ...file.citations],
        advocate_notes: [{ ...NOTE, text_sw: "Kanuni 4(2) imesomwa kama kusogeza siku ya mwisho hadi siku ya kazi inayofuata.", text_en: "r.4(2) is read as moving the last day on to the next working day." }],
        moveable_holidays_missing: r.unknownMoveable,
        condonation: null,
        next_step: { text_sw: `Hatua inayofuata: jaza ${(form("CMA F.1") || {}).id || "CMA F.1"}, ${(form("CMA F.1") || {}).title_sw || ""}.`,
                     text_en: `Next step: fill in ${(form("CMA F.1") || {}).id || "CMA F.1"}, ${(form("CMA F.1") || {}).title_en || ""}.`, form: file.form, citations: file.citations },
        reminders: r.passed ? [] : [7, 2].filter(n => r.daysLeft > n).map(n => dateOut(addDays(r.last, -n))),
        reminders_note: { text_sw: "Vikumbusho ni mpangilio wa programu, si sheria.", text_en: "Reminders are an app setting, not law." } };
      if (r.unknownMoveable.length) out.advocate_notes.push({ status: "legal editor to enter the dates",
        text_sw: `Sikukuu za Idd na Maulidi za mwaka ${r.unknownMoveable.join(", ")} bado hazijaingizwa. Hesabu hii inadhani hakuna sikukuu isiyoorodheshwa katika kipindi hiki.`,
        text_en: `Eid and Maulidi dates for ${r.unknownMoveable.join(", ")} are not entered yet. This count assumes no unlisted public holiday falls in the period.` });
      if (r.passed) {
        const r11 = E.byKey("tz-gn-2007-64", "11"); if (!r11) return unavailable("GN 64/2007 r.11 is not loaded");
        const f2 = form("CMA F.2");
        out.condonation = { form: formOut(f2),
          text_sw: `Muda umepita: unaweza kuomba kuruhusiwa kuwasilisha nje ya muda. Jaza ${f2 ? f2.id : "CMA F.2"} na uiwasilishe pamoja na CMA F.1. Utaeleza kiwango cha kuchelewa, sababu zake, nafasi yako ya kushinda, na madhara kwa upande mwingine.`,
          text_en: `Late: you can apply for condonation. Fill in ${f2 ? f2.id : "CMA F.2"} and file it with CMA F.1. You explain how late you are, why, your prospects of success, and any prejudice to the other side.`,
          citation: stepCitation({ rec: r11, ref: "11", text: E.subsections(r11.text).slice(0, 3).map(s => s.text).join("\n") }, "condonation") };
        out.citations.push(out.condonation.citation);
      }
      return out;
    }

    // The questions with their labels, so the interface writes no legal wording of its own (R-8, R-9)
    const options = () => ({
      kind: ch("Aina ya mgogoro", "Kind of dispute", [["termination", "Niliachishwa kazi", "I was dismissed"], ["other", "Mgogoro mwingine wa kazi (k.m. mshahara haujalipwa)", "Another labour dispute (e.g. unpaid wages)"],
        ["excluded_service", "Nilikuwa jeshini, polisi, magereza, JKT, zimamoto au uhamiaji", "I served in the army, police, prisons, National Service, fire and rescue or immigration", NOTE.status]]),
      // The help lines restate GN 64/2007 r.10(1) and (2); which of the two dates to pick waits for the advocate (query A-03)
      event_date: {
        termination: { question_sw: "Tarehe uliyoachishwa kazi", question_en: "Date you were dismissed", help_status: NOTE.status,
          help_sw: "Kanuni inataja tarehe mbili: siku ajira ilipositishwa, au siku mwajiri alipotoa uamuzi wa mwisho wa kukuachisha au kuthibitisha uamuzi huo. Kama hujui utumie ipi, tumia ya mapema zaidi.",
          help_en: "The rule names two dates: the day the employment ended, or the day the employer made a final decision to dismiss you or upheld that decision. If you are not sure which to use, use the earlier one." },
        other: { question_sw: "Tarehe mgogoro ulipotokea", question_en: "Date the dispute arose", help_status: NOTE.status,
          help_sw: "Kwa mfano, siku ambayo mshahara ulipaswa kulipwa lakini haukulipwa.", help_en: "For example, the day the wages were due but were not paid." } },
      region: { question_sw: "Mkoa (si lazima)", question_en: "Region (optional)" } });
    return { deadline: cmaRoute, options, stepCitation, form, formOut };
  }
  return { make, fmt, dateOut, addDays, todayTZ, ISO, bad, unavailable, oneOf, NOTE, ch };
}));
